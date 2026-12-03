import type { PublicRegistrationField } from '@event-platform/shared';
import { identityForm, type IdentityForm } from '@/features/public/registration-identity';

/** What a column of the file feeds: part of the person, a question of the form, or nothing. */
export type Target = 'ignore' | 'full' | 'first' | 'last' | 'email' | 'phone' | `q:${string}`;

export const plain = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

const ALIASES: Array<[Target, string[]]> = [
  ['email', ['email', 'mail', 'adresseemail', 'adressemail', 'emailaddress', 'courriel']],
  ['first', ['firstname', 'prenom', 'prenoms', 'givenname']],
  ['last', ['lastname', 'surname', 'nomdefamille', 'familyname']],
  ['full', ['name', 'fullname', 'nom', 'nomcomplet', 'firstandlastname', 'prenometnom', 'nometprenom', 'nometprenoms', 'participant']],
  ['phone', ['phone', 'telephone', 'tel', 'mobile', 'phonenumber', 'numero', 'numerodetelephone', 'contact', 'whatsapp']],
];

/** Common other names of a question, so "Pays" finds "Country". */
const SYNONYMS: string[][] = [['country', 'pays'], ['address', 'adress', 'adresse'], ['city', 'ville'], ['company', 'entreprise', 'organisation', 'organization', 'societe']];

export const isEmailValue = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const isPhoneValue = (value: string): boolean => /^\+?[\d\s().-]{7,}$/.test(value.trim());

export function identityOf(fields: PublicRegistrationField[]): IdentityForm {
  return identityForm(fields, { fullName: 'Name', email: 'Email', emailHelp: '' });
}

/** The organiser's questions that are not already the person's name, e-mail or phone. */
export function otherQuestions(fields: PublicRegistrationField[]): PublicRegistrationField[] {
  const { keys, split } = identityOf(fields);
  const identity = new Set([keys.full, keys.email, keys.phone, split.first, split.last]);
  return fields.filter((field) => !identity.has(field.key));
}

/** A first line holding an address is already a person, not column titles. */
export const hasTitles = (lines: string[][]): boolean => !(lines[0] ?? []).some(isEmailValue);

function byTitle(title: string, fields: PublicRegistrationField[]): Target {
  if (!title) return 'ignore';
  const names = SYNONYMS.find((group) => group.includes(title)) ?? [title];
  const question = otherQuestions(fields).find((field) => names.includes(plain(field.label)) || names.includes(plain(field.key)));
  if (question) return `q:${question.key}`;
  // The organiser's own wording for a part of the person.
  const { keys, split } = identityOf(fields);
  const own = (['full', 'email', 'phone', 'first', 'last'] as const).find((role) => {
    const key = role === 'first' || role === 'last' ? split[role] : keys[role];
    const field = fields.find((entry) => entry.key === key);
    return field && [plain(field.label), plain(field.key)].includes(title);
  });
  return own ?? ALIASES.find(([, words]) => words.includes(title))?.[0] ?? 'ignore';
}

/** Reads the titles first, then looks at the values for an e-mail, a phone and a name. */
export function guessTargets(titles: string[], body: string[][], fields: PublicRegistrationField[]): Target[] {
  const width = Math.max(titles.length, ...body.map((line) => line.length), 0);
  const targets: Target[] = [];
  for (let column = 0; column < width; column += 1) {
    const guess = byTitle(plain(titles[column] ?? ''), fields);
    targets.push(targets.includes(guess) ? 'ignore' : guess);
  }

  const sample = body.slice(0, 20);
  const mostly = (column: number, test: (value: string) => boolean): boolean => {
    const values = sample.map((line) => (line[column] ?? '').trim()).filter(Boolean);
    return values.length > 0 && values.filter(test).length / values.length >= 0.7;
  };
  const claim = (role: Target, test: (value: string) => boolean): void => {
    if (targets.includes(role)) return;
    const column = targets.findIndex((target, index) => target === 'ignore' && mostly(index, test));
    if (column >= 0) targets[column] = role;
  };
  claim('email', isEmailValue);
  claim('phone', isPhoneValue);
  if (!targets.includes('first') && !targets.includes('last')) claim('full', (value) => /^\p{L}[\p{L}'’.-]*(\s+\p{L}[\p{L}'’.-]*)+$/u.test(value));

  return targets;
}
