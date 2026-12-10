import { DEFAULT_ORGANIZATION_MODULE_KEYS, DEFAULT_REGISTRATION_FORM } from '@event-platform/shared';

/** Modules every new event (and every edition) starts with. */
export const INITIAL_MODULE_KEYS = ['core', 'reporting'];

/**
 * The modules of a new event: the initial ones plus what its organisation is granted.
 * `choice` is the stored value; anything but a list means no administrator chose yet.
 */
export function startingModuleKeys(initial: readonly string[], choice: unknown): string[] {
  const granted = Array.isArray(choice) ? (choice as string[]) : DEFAULT_ORGANIZATION_MODULE_KEYS;
  return [...new Set([...initial, ...granted])];
}

/** The registration form written together with a new event, so it can be edited at once. */
export function startingRegistrationForm(organizationId: string) {
  return {
    create: {
      organizationId,
      title: DEFAULT_REGISTRATION_FORM.title,
      fields: { create: DEFAULT_REGISTRATION_FORM.fields.map((field) => ({ ...field, organizationId })) },
    },
  };
}
