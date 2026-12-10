import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CAPABILITY_KEYS, type PublicRegistrationField } from '@event-platform/shared';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { eventAdminApi } from '@/services/event-admin.api';
import { RegistrationFiles } from './RegistrationFiles';

const field = (key: string, label: string, type: string) => ({ key, label, type, required: false, placeholder: null, helpText: null, options: null }) as PublicRegistrationField;
const fields = [field('name', 'Name', 'TEXT'), field('country', 'Country', 'TEXT'), field('email', 'Email', 'EMAIL')];

function upload(text: string): void {
  render(
    <I18nProvider>
      <RegistrationFiles slug="acme" eventId="e1" fileName="list" fields={fields} filters={{}} can={(key) => key === CAPABILITY_KEYS.registrationsImport} onImported={() => undefined} />
    </I18nProvider>,
  );
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File([text], 'people.csv')] } });
}

describe('RegistrationFiles', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('shows what was read, saves nothing before confirmation, then imports the ready lines', async () => {
    const send = vi.spyOn(eventAdminApi, 'importRegistrations').mockResolvedValue([{ email: 'a@example.org', status: 'CREATED', message: null }]);

    upload('Nom complet;Mail;Pays\nAmina Sow;a@example.org;Benin\nBio Kan;wrong;Togo\n');

    expect(await screen.findByRole('cell', { name: 'Amina Sow' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Benin' })).toBeTruthy();
    expect(screen.getByText('1 ready to import, 1 with a problem.')).toBeTruthy();
    expect(send).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Import 1 people' }));

    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send.mock.calls[0]![2]).toMatchObject({ sendBadges: false, rows: [{ email: 'a@example.org', firstName: 'Amina', lastName: 'Sow' }] });
    expect(await screen.findByText(/1 registered/)).toBeTruthy();
  });

  it('blocks the import until a column is chosen for the e-mail', async () => {
    upload('Name,Contact info\nAmina Sow,unknown\n');

    expect(await screen.findByText('Choose which column holds the email address.')).toBeTruthy();
    fireEvent.change(document.querySelectorAll('select')[1]!, { target: { value: 'email' } });

    expect(screen.getByText('0 ready to import, 1 with a problem.')).toBeTruthy();
  });
});
