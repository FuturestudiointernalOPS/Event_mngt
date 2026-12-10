import { describe, expect, it } from 'vitest';
import type { PublicRegistrationField } from '@event-platform/shared';
import { openImport, readLines } from './registration-import';

const field = (key: string, label: string, type: string) => ({ key, label, type, required: false, placeholder: null, helpText: null, options: null }) as PublicRegistrationField;
const form = [field('name', 'Name', 'TEXT'), field('country', 'Country', 'TEXT'), field('phone', 'Phone', 'PHONE'), field('email', 'Email', 'EMAIL')];

const read = (lines: string[][]) => {
  const file = openImport(lines, form);
  return { targets: file.targets, lines: readLines(file, file.targets, form) };
};

describe('import analysis', () => {
  it('matches the column titles to the form, whatever their order, case or language', () => {
    const { lines } = read([['EMAIL', 'Pays', 'Nom complet', 'Téléphone'], ['A@example.org', 'Benin', 'Amina Sow', '+229 97 00 00']]);

    expect(lines[0]!.row).toMatchObject({ email: 'a@example.org', firstName: 'Amina', lastName: 'Sow', phone: '+229 97 00 00' });
    expect(lines[0]!.row!.answers).toContainEqual({ fieldKey: 'country', value: 'Benin' });
  });

  it('recognises the person from the values when the titles say nothing', () => {
    const { targets, lines } = read([['A', 'B', 'C'], ['Amina Sow', 'a@example.org', '97 00 00 00']]);

    expect(targets).toEqual(['full', 'email', 'phone']);
    expect(lines[0]!.problem).toBeNull();
  });

  it('keeps the first line of a file without titles', () => {
    const { lines } = read([['Amina Sow', 'a@example.org'], ['Bio Kan', 'b@example.org']]);

    expect(lines.map((line) => [line.number, line.name])).toEqual([[1, 'Amina Sow'], [2, 'Bio Kan']]);
  });

  it('keeps separate first names whole and says what is wrong with a line', () => {
    const { lines } = read([
      ['First name', 'Last name', 'E-mail'],
      ['Marie Claire', 'Sow', 'a@example.org'],
      ['Bo', '', 'not-an-address'],
      ['Ana', 'Li', 'a@example.org'],
      ['', '', 'c@example.org'],
    ]);

    expect(lines[0]!.row).toMatchObject({ firstName: 'Marie Claire', lastName: 'Sow' });
    expect(lines.map((line) => line.problem)).toEqual([null, 'badEmail', 'repeated', 'noName']);
  });
});
