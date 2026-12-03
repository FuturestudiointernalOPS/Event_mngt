import { describe, expect, it } from 'vitest';
import { saveRegistrationFormRequestSchema, DEFAULT_REGISTRATION_FORM } from '@event-platform/shared';
import { INITIAL_MODULE_KEYS, startingModuleKeys, startingRegistrationForm } from './events.constants';

describe('startingModuleKeys', () => {
  // Regression: events were created without registration or check-in, so scanning was refused.
  it('grants publishing, registration and check-in by default', () => {
    expect(startingModuleKeys(INITIAL_MODULE_KEYS, null)).toEqual(['core', 'reporting', 'publishing', 'registration', 'checkin']);
  });

  it('respects the choice a platform administrator made', () => {
    expect(startingModuleKeys(INITIAL_MODULE_KEYS, ['registration'])).toEqual(['core', 'reporting', 'registration']);
    expect(startingModuleKeys(INITIAL_MODULE_KEYS, [])).toEqual(['core', 'reporting']);
  });
});

describe('startingRegistrationForm', () => {
  it('writes the default questions inside the organisation of the event', () => {
    const { create } = startingRegistrationForm('org-1');
    expect(create.fields.create.map((field) => field.key)).toEqual(['name', 'country', 'phone', 'email', 'address']);
    expect(create.fields.create.every((field) => field.organizationId === 'org-1')).toBe(true);
  });

  it('is a form the organiser can save again unchanged', () => {
    expect(saveRegistrationFormRequestSchema.safeParse(DEFAULT_REGISTRATION_FORM).success).toBe(true);
  });
});
