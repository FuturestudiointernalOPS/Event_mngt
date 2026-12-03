import { describe, expect, it } from 'vitest';
import { isEmail, personProblems } from './registration-steps';

const complete = { firstName: 'Awa', lastName: 'Koné', email: 'awa@example.org', phone: '' };

describe('registration steps', () => {
  it('lets a complete person continue, the phone being optional', () => {
    expect(personProblems(complete)).toEqual({});
  });

  it('names every missing field', () => {
    expect(personProblems({ firstName: ' ', lastName: '', email: '', phone: '' })).toEqual({
      firstName: 'required',
      lastName: 'required',
      email: 'required',
    });
  });

  it('refuses an incomplete address', () => {
    expect(personProblems({ ...complete, email: 'awa@example' })).toEqual({ email: 'email' });
    expect(isEmail('  awa@example.org ')).toBe(true);
  });
});
