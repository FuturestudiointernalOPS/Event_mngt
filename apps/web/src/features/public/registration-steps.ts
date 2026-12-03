export interface Person {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export type PersonProblem = 'required' | 'email';

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/**
 * What stops the visitor from leaving the first step. The server stays the authority:
 * this only avoids discovering an obvious mistake two screens later.
 */
export function personProblems(person: Person): Partial<Record<keyof Person, PersonProblem>> {
  const problems: Partial<Record<keyof Person, PersonProblem>> = {};
  if (!person.firstName.trim()) problems.firstName = 'required';
  if (!person.lastName.trim()) problems.lastName = 'required';
  if (!person.email.trim()) problems.email = 'required';
  else if (!isEmail(person.email)) problems.email = 'email';
  return problems;
}
