import type { RegistrationFieldType } from '@event-platform/shared';

export const FIELD_TYPES: RegistrationFieldType[] = ['TEXT', 'EMAIL', 'PHONE', 'TEXTAREA', 'NUMBER', 'DATE', 'URL', 'SELECT', 'MULTI_SELECT', 'CHECKBOX'];
export const CHOICE_TYPES: string[] = ['SELECT', 'MULTI_SELECT'];

export const fieldKey = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);

/** "A, B" typed by the organiser, as the options of a choice question. */
export function optionsFrom(text: string): Array<{ value: string; label: string }> | undefined {
  const options = text.split(',').map((label) => label.trim()).filter(Boolean).map((label) => ({ value: fieldKey(label), label }));
  return options.length > 0 ? options : undefined;
}
