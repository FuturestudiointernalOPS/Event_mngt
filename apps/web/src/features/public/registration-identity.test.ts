import type { PublicRegistrationField } from '@event-platform/shared';
import { describe, expect, it } from 'vitest';
import { formAnswers, identityForm, identityProblems, readIdentity } from './registration-identity';

const labels = { fullName: 'First and last name', email: 'Email', emailHelp: 'help' };
const field = (label: string, type = 'TEXT') => ({ key: label.toLowerCase(), label, type, required: false }) as PublicRegistrationField;

describe('identityForm', () => {
  it('asks nothing more when the organiser already asks for a name and an address', () => {
    const form = identityForm([field('email', 'EMAIL'), field('phone', 'PHONE'), field('name'), field('testing', 'NUMBER')], labels);

    expect(form.added).toEqual([]);
    expect(form.fields.map((entry) => entry.label)).toEqual(['email', 'phone', 'name', 'testing']);
    expect(readIdentity(form, { email: 'a@b.co', phone: '123456', name: 'Amina  Sow Diallo' })).toEqual({
      firstName: 'Amina', lastName: 'Sow Diallo', email: 'a@b.co', phone: '123456',
    });
  });

  it('adds only the missing name and address', () => {
    const form = identityForm([field('Company')], labels);

    expect(form.fields.map((entry) => entry.label)).toEqual(['First and last name', 'Email', 'Company']);
    expect(form.added).toEqual(['__full', '__email']);
  });

  it('asks "Prénom" and "Nom" in one box, and still answers both questions', () => {
    const form = identityForm([field('Prénom'), field('Nom'), field('Courriel', 'EMAIL')], labels);

    expect(form.fields.map((entry) => entry.label)).toEqual(['First and last name', 'Courriel']);
    const typed = { __full: 'Awa Koné', courriel: 'awa@example.org' };
    expect(readIdentity(form, typed)).toMatchObject({ firstName: 'Awa', lastName: 'Koné' });
    expect(formAnswers(form, typed)).toEqual({ courriel: 'awa@example.org', 'prénom': 'Awa', nom: 'Koné' });
  });

  it('names what is missing or incomplete', () => {
    const form = identityForm([], labels);

    expect(identityProblems(form, {})).toEqual({ __full: 'required', __email: 'required' });
    expect(identityProblems(form, { __full: 'Awa', __email: 'awa@x' })).toEqual({ __full: 'fullName', __email: 'email' });
    expect(identityProblems(form, { __full: 'Awa Koné', __email: 'awa@example.org' })).toEqual({});
  });
});
