import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { eventAdminApi } from '@/services/event-admin.api';
import RegistrationSetupTab from './RegistrationSetupTab';

const stored = { title: 'Form', description: null, fields: [{ key: 'phone', label: 'phone', type: 'PHONE', required: false, sortOrder: 1, placeholder: null, helpText: null, options: null }] };

vi.mock('@/services/event-admin.api', () => ({
  eventAdminApi: { registrationForm: vi.fn(), saveRegistrationForm: vi.fn() },
}));

describe('RegistrationSetupTab', () => {
  afterEach(cleanup);

  it('saves the listed fields and the one being typed with a single button', async () => {
    vi.mocked(eventAdminApi.registrationForm).mockResolvedValue(stored as never);
    vi.mocked(eventAdminApi.saveRegistrationForm).mockResolvedValue(stored as never);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <MemoryRouter>
            <Routes>
              <Route element={<Outlet context={{ slug: 'org', eventId: 'e1', can: () => true }} />}>
                <Route path="/" element={<RegistrationSetupTab />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );

    await screen.findByDisplayValue('phone');
    fireEvent.change(document.getElementById('f-label')!, { target: { value: 'Company' } });
    const save = screen.getByRole('button', { name: /^(Save the form|Enregistrer le formulaire)$/ });
    fireEvent.click(save);

    await waitFor(() => expect(eventAdminApi.saveRegistrationForm).toHaveBeenCalledTimes(1));
    const [, , payload] = vi.mocked(eventAdminApi.saveRegistrationForm).mock.calls[0]!;
    expect(payload.fields.map((field) => field.label)).toEqual(['phone', 'Company']);
  });

  it('lets a listed question be edited and keeps its key', async () => {
    vi.mocked(eventAdminApi.registrationForm).mockResolvedValue(stored as never);
    vi.mocked(eventAdminApi.saveRegistrationForm).mockClear().mockResolvedValue(stored as never);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <MemoryRouter>
            <Routes>
              <Route element={<Outlet context={{ slug: 'org', eventId: 'e1', can: () => true }} />}>
                <Route path="/" element={<RegistrationSetupTab />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );

    fireEvent.change(await screen.findByDisplayValue('phone'), { target: { value: 'Mobile' } });
    fireEvent.click(screen.getByRole('button', { name: /Save the form|Enregistrer le formulaire/ }));

    await waitFor(() => expect(eventAdminApi.saveRegistrationForm).toHaveBeenCalled());
    expect(vi.mocked(eventAdminApi.saveRegistrationForm).mock.calls[0]![2].fields).toMatchObject([{ key: 'phone', label: 'Mobile' }]);
  });

  it('adds several fields to the list before saving them all at once', async () => {
    vi.mocked(eventAdminApi.registrationForm).mockResolvedValue(stored as never);
    vi.mocked(eventAdminApi.saveRegistrationForm).mockClear().mockResolvedValue(stored as never);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <MemoryRouter>
            <Routes>
              <Route element={<Outlet context={{ slug: 'org', eventId: 'e1', can: () => true }} />}>
                <Route path="/" element={<RegistrationSetupTab />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );

    await screen.findByDisplayValue('phone');
    const label = (): HTMLElement => document.getElementById('f-label')!;
    for (const name of ['Company', 'City']) {
      fireEvent.change(label(), { target: { value: name } });
      fireEvent.click(screen.getByRole('button', { name: /^(Add the field|Ajouter le champ)$/ }));
    }
    expect(eventAdminApi.saveRegistrationForm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^(Save the form|Enregistrer le formulaire)$/ }));

    await waitFor(() => expect(eventAdminApi.saveRegistrationForm).toHaveBeenCalledTimes(1));
    expect(vi.mocked(eventAdminApi.saveRegistrationForm).mock.calls[0]![2].fields.map((field) => field.label)).toEqual(['phone', 'Company', 'City']);
  });
});
