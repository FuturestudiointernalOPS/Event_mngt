import { describe, expect, it } from 'vitest';
import type { PublicRegistrationField, RegistrationSummary } from '@event-platform/shared';
import { questionColumns } from './registration-table';

const field = (key: string, type: string, options: unknown = null) => ({ key, label: key, type, required: false, placeholder: null, helpText: null, options }) as PublicRegistrationField;

describe('questionColumns', () => {
  it('shows one column per question, without repeating the name, e-mail and phone', () => {
    const columns = questionColumns([field('name', 'TEXT'), field('email', 'EMAIL'), field('phone', 'PHONE'), field('size', 'SELECT', [{ value: 's', label: 'Small' }])]);

    expect(columns.map((column) => column.label)).toEqual(['size']);
    expect(columns[0]!.value({ answers: [{ fieldKey: 'size', value: 's' }] } as RegistrationSummary)).toBe('Small');
    expect(columns[0]!.value({} as RegistrationSummary)).toBe('');
  });
});
