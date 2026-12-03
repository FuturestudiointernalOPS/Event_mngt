import type { PublicRegistrationField, RegistrationSummary } from '@event-platform/shared';
import { identityForm } from '@/features/public/registration-identity';

export interface Column {
  label: string;
  value: (row: RegistrationSummary) => string;
}

/**
 * One column per question of the form. The name, e-mail and phone questions are left out:
 * the person's own columns already show them.
 */
export function questionColumns(fields: PublicRegistrationField[]): Column[] {
  const identity = identityForm(fields, { fullName: '', email: '', emailHelp: '' });
  const shown = new Set([identity.keys.full, identity.keys.email, identity.keys.phone, identity.split.first, identity.split.last]);

  return fields
    .filter((field) => !shown.has(field.key))
    .map((field) => ({
      label: field.label,
      value: (row) => {
        const answer = row.answers?.find((entry) => entry.fieldKey === field.key)?.value;
        if (answer === undefined) return '';
        const labelOf = (raw: string): string => field.options?.find((option) => option.value === raw)?.label ?? raw;
        return Array.isArray(answer) ? answer.map(labelOf).join('; ') : labelOf(String(answer));
      },
    }));
}

export const fullName = (row: RegistrationSummary): string => `${row.person.firstName} ${row.person.lastName}`.trim();
