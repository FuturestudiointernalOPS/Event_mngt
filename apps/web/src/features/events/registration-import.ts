import { importRegistrationRowSchema, type ImportRegistrationRow, type PublicRegistrationField, type RegistrationAnswerValue } from '@event-platform/shared';
import { formAnswers } from '@/features/public/registration-identity';
import { guessTargets, hasTitles, identityOf, isEmailValue, plain, type Target } from './import-columns';

export type LineProblem = 'noName' | 'noEmail' | 'badEmail' | 'repeated' | 'invalid';

export interface ImportLine {
  /** Line number as a spreadsheet shows it. */
  number: number;
  name: string;
  email: string;
  phone: string;
  /** Question key to the text found in the file. */
  answers: Record<string, string>;
  row: ImportRegistrationRow | null;
  problem: LineProblem | null;
}

export interface ImportFile {
  titles: string[];
  body: string[][];
  firstNumber: number;
}

export function openImport(lines: string[][], fields: PublicRegistrationField[]): ImportFile & { targets: Target[] } {
  const titled = hasTitles(lines);
  const body = titled ? lines.slice(1) : lines;
  const header = titled ? (lines[0] ?? []) : [];
  const targets = guessTargets(header, body, fields);
  const titles = targets.map((_, index) => header[index]?.trim() || `#${index + 1}`);
  return { titles, body, firstNumber: titled ? 2 : 1, targets };
}

const YES = ['true', 'yes', 'oui', '1', 'x'];

function typed(field: PublicRegistrationField, text: string): RegistrationAnswerValue {
  const option = (raw: string): string => field.options?.find((entry) => plain(entry.label) === plain(raw) || entry.value === raw)?.value ?? raw;
  if (field.type === 'SELECT') return option(text);
  if (field.type === 'MULTI_SELECT') return text.split(';').map((part) => option(part.trim())).filter(Boolean);
  if (field.type === 'CHECKBOX') return YES.includes(plain(text));
  if (field.type === 'NUMBER' && !Number.isNaN(Number(text))) return Number(text);
  // Excel stores a date as the number of days since the end of 1899.
  if (field.type === 'DATE' && /^\d{5}(\.\d+)?$/.test(text)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(text)) * 86_400_000).toISOString().slice(0, 10);
  return text;
}

/** Turns every line into a registration, or says why it cannot become one. */
export function readLines(file: ImportFile, targets: Target[], fields: PublicRegistrationField[]): ImportLine[] {
  const form = identityOf(fields);
  const seen = new Set<string>();

  return file.body.map((line, index) => {
    const cell = (target: Target): string => {
      const at = targets.indexOf(target);
      return at < 0 ? '' : (line[at] ?? '').trim().replace(/^'(?=[=@+-])/, '');
    };
    const first = cell('first');
    const last = cell('last');
    const full = cell('full') || [first, last].filter(Boolean).join(' ');
    const [head = '', ...rest] = full.split(/\s+/);
    // Separate columns are kept as they are: a first name may hold two words.
    const person = first && last ? { firstName: first, lastName: last } : { firstName: head, lastName: rest.join(' ') };
    const email = cell('email').toLowerCase();
    const phone = cell('phone');

    const texts: Record<string, string> = {};
    const answers: Record<string, RegistrationAnswerValue> = {};
    for (const field of fields) {
      const text = cell(`q:${field.key}`);
      if (text) { texts[field.key] = text; answers[field.key] = typed(field, text); }
    }
    if (form.keys.full) answers[form.keys.full] = full;
    if (form.keys.email) answers[form.keys.email] = email;
    if (form.keys.phone && phone) answers[form.keys.phone] = phone;
    const own = formAnswers(form, answers);
    if (form.split.first) own[form.split.first] = person.firstName;
    if (form.split.last) own[form.split.last] = person.lastName;

    const parsed = importRegistrationRowSchema.safeParse({
      email,
      ...person,
      phone: phone.length >= 3 ? phone : undefined,
      answers: Object.entries(own).filter(([, value]) => value !== '').map(([fieldKey, value]) => ({ fieldKey, value })),
    });

    let problem: LineProblem | null = null;
    if (!full) problem = 'noName';
    else if (!email) problem = 'noEmail';
    else if (!isEmailValue(email)) problem = 'badEmail';
    else if (seen.has(email)) problem = 'repeated';
    else if (!parsed.success) problem = 'invalid';
    if (!problem) seen.add(email);

    return { number: file.firstNumber + index, name: full, email, phone, answers: texts, problem, row: !problem && parsed.success ? parsed.data : null };
  });
}
