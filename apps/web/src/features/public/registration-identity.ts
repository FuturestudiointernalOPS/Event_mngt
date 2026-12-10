import type { PublicRegistrationField, RegistrationAnswerValue } from '@event-platform/shared';

/**
 * Every registration needs a name and an e-mail address (the badge is sent there, and
 * duplicates are detected on it). They are read from the organiser's own questions; a
 * question is added only for what the organiser did not ask.
 */
type Role = 'full' | 'email' | 'phone';

export interface IdentityForm {
  fields: PublicRegistrationField[];
  keys: Partial<Record<Role, string>>;
  /** Keys of the added questions: their answers are identity only, not part of the form. */
  added: string[];
  /** The organiser's separate first and family name questions, filled from the single name field. */
  split: { first?: string; last?: string };
}

export type Identity = { firstName: string; lastName: string; email: string; phone: string };
export type IdentityProblem = 'required' | 'email' | 'fullName';
export interface AddedLabels { fullName: string; email: string; emailHelp: string }

const FIRST = ['first_name', 'firstname', 'prenom', 'prenoms'];
const LAST = ['last_name', 'lastname', 'surname', 'nom_de_famille'];
const FULL = ['name', 'full_name', 'fullname', 'your_name', 'nom', 'nom_complet', 'votre_nom', 'nom_prenom', 'nom_et_prenom', 'nom_et_prenoms'];

const plain = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

export function identityForm(own: PublicRegistrationField[], labels: AddedLabels): IdentityForm {
  const named = (names: string[]) => own.find((field) => field.type === 'TEXT' && names.includes(plain(field.label)));
  const first = named(FIRST);
  // "Nom" beside "Prénom" is the family name; alone, it is the whole name.
  const last = named(first ? [...LAST, 'nom'] : LAST);
  const full = first || last ? undefined : named(FULL);
  const email = own.find((field) => field.type === 'EMAIL');
  const phone = own.find((field) => field.type === 'PHONE');

  const keys: IdentityForm['keys'] = { full: full?.key, email: email?.key, phone: phone?.key };
  const made = (role: Role, label: string, type: 'TEXT' | 'EMAIL', helpText: string | null = null): PublicRegistrationField => {
    keys[role] = `__${role}`;
    return { key: `__${role}`, label, type, required: true, sortOrder: 0, placeholder: null, helpText, options: null } as PublicRegistrationField;
  };

  const added: PublicRegistrationField[] = [];
  // First and family name are always asked in one box, wherever the organiser put them.
  const separate = [first?.key, last?.key].filter((key): key is string => Boolean(key));
  const combined = separate.length > 0 ? made('full', labels.fullName, 'TEXT') : undefined;
  if (!full && !combined) added.push(made('full', labels.fullName, 'TEXT'));
  if (!email) added.push(made('email', labels.email, 'EMAIL', labels.emailHelp));

  const shown = own.flatMap((field) => {
    if (separate.includes(field.key)) return field.key === own.find((entry) => separate.includes(entry.key))?.key && combined ? [combined] : [];
    return [field.key === full?.key || field.key === email?.key ? { ...field, required: true } : field];
  });
  return {
    fields: [...added, ...shown],
    keys,
    added: [...added, ...(combined ? [combined] : [])].map((field) => field.key),
    split: { first: first?.key, last: last?.key },
  };
}

export function readIdentity(form: IdentityForm, answers: Record<string, RegistrationAnswerValue>): Identity {
  const text = (key: string | undefined): string => (key ? String(answers[key] ?? '').trim() : '');
  const [head = '', ...rest] = text(form.keys.full).split(/\s+/);
  return { firstName: head, lastName: rest.join(' '), email: text(form.keys.email), phone: text(form.keys.phone) };
}

/** What is sent as the organiser's answers: without the added questions, with the split names. */
export function formAnswers(form: IdentityForm, answers: Record<string, RegistrationAnswerValue>): Record<string, RegistrationAnswerValue> {
  const who = readIdentity(form, answers);
  const own = Object.fromEntries(Object.entries(answers).filter(([key]) => !form.added.includes(key)));
  if (form.split.first) own[form.split.first] = who.firstName;
  if (form.split.last) own[form.split.last] = who.lastName;
  return own;
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** What stops the form from being sent, by field key. The server stays the authority. */
export function identityProblems(form: IdentityForm, answers: Record<string, RegistrationAnswerValue>): Record<string, IdentityProblem> {
  const who = readIdentity(form, answers);
  const problems: Record<string, IdentityProblem> = {};
  const { full, email } = form.keys;
  if (full && !who.lastName) problems[full] = who.firstName ? 'fullName' : 'required';
  if (email && !who.email) problems[email] = 'required';
  else if (email && !isEmail(who.email)) problems[email] = 'email';
  return problems;
}
