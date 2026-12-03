import type { RegistrationFieldType } from './registration-forms';

/** The questions a new event starts with. The organiser may rename, change or remove any. */
export const DEFAULT_REGISTRATION_FORM: {
  title: string;
  fields: Array<{ key: string; label: string; type: RegistrationFieldType; required: boolean; sortOrder: number }>;
} = {
  title: 'Registration form',
  fields: [
    { key: 'name', label: 'Name', type: 'TEXT', required: true, sortOrder: 1 },
    { key: 'country', label: 'Country', type: 'TEXT', required: false, sortOrder: 2 },
    { key: 'phone', label: 'Phone', type: 'PHONE', required: false, sortOrder: 3 },
    { key: 'email', label: 'Email', type: 'EMAIL', required: true, sortOrder: 4 },
    { key: 'address', label: 'Address', type: 'TEXT', required: false, sortOrder: 5 },
  ],
};
