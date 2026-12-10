import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { publicApi } from '@/services/public.api';
import EventRegistrationPage from './EventRegistrationPage';

const field = (key: string, type: string) => ({ key, label: key, type, required: false, sortOrder: 1, placeholder: null, helpText: null, options: null });

vi.mock('@/services/events.api', () => ({ eventsApi: { publicContext: vi.fn().mockResolvedValue({ organization: { name: 'Org', slug: 'org' }, branding: null, event: { name: 'Talent', slug: 'talent', startsAt: '2026-12-10T09:00:00.000Z', endsAt: '2026-12-10T17:00:00.000Z' } }) } }));
vi.mock('@/services/visits.api', () => ({ visitsApi: { record: vi.fn().mockResolvedValue(undefined), list: vi.fn() } }));
vi.mock('@/services/public.api', () => ({ publicApi: { form: vi.fn(), register: vi.fn(), myRegistration: vi.fn(), forgetRegistration: vi.fn() } }));
vi.mock('@/components/branding/ThemeProvider', () => ({ ThemeProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/components/branding/BrandLogo', () => ({ BrandLogo: () => null }));

describe('EventRegistrationPage', () => {
  afterEach(cleanup);

  it('shows only the questions of the organiser and registers from their answers', async () => {
    vi.mocked(publicApi.form).mockResolvedValue({
      event: { name: 'Talent' }, window: { isOpen: true }, categories: [], consentDocuments: [],
      form: { fields: [field('email', 'EMAIL'), field('name', 'TEXT')] },
    } as never);
    vi.mocked(publicApi.myRegistration).mockResolvedValue({ registration: null });
    vi.mocked(publicApi.register).mockResolvedValue({ reference: 'REF-1' } as never);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <MemoryRouter initialEntries={['/e/talent']}>
            <Routes><Route path="/e/:eventSlug" element={<EventRegistrationPage />} /></Routes>
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );

    fireEvent.change(await screen.findByLabelText('email *'), { target: { value: 'amina@example.org' } });
    fireEvent.change(screen.getByLabelText('name *'), { target: { value: 'Amina Sow' } });
    expect(document.querySelectorAll('input')).toHaveLength(2);
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['1. Participant', '2. Confirmation']);
    const actions = /(Add to my calendar|Ajouter à mon agenda|^Share$|^Partager$)/;
    expect(screen.queryAllByRole('button', { name: actions })).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /^(Register|S’inscrire|S'inscrire)/ }));

    await waitFor(() => expect(publicApi.register).toHaveBeenCalledTimes(1));
    expect(vi.mocked(publicApi.register).mock.calls[0]![1]).toMatchObject({ firstName: 'Amina', lastName: 'Sow', email: 'amina@example.org' });
    expect(await screen.findAllByRole('button', { name: actions })).toHaveLength(2);
  });

  it('shows a returning registrant their confirmation, and the form again for someone else', async () => {
    vi.mocked(publicApi.form).mockResolvedValue({
      event: { name: 'Talent' }, window: { isOpen: true }, categories: [], consentDocuments: [],
      form: { fields: [field('email', 'EMAIL'), field('name', 'TEXT')] },
    } as never);
    vi.mocked(publicApi.myRegistration).mockResolvedValue({
      registration: { receipt: { reference: 'REF-9' } as never, firstName: 'Amina', lastName: 'Sow', categoryKey: null },
    });
    vi.mocked(publicApi.forgetRegistration).mockResolvedValue(undefined);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <MemoryRouter initialEntries={['/e/talent']}>
            <Routes><Route path="/e/:eventSlug" element={<EventRegistrationPage />} /></Routes>
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('REF-9')).toBeDefined();
    expect(document.querySelectorAll('input')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Register someone else|Inscrire une autre personne/ }));

    expect(await screen.findByLabelText('email *')).toBeDefined();
    expect(publicApi.forgetRegistration).toHaveBeenCalledWith('talent');
  });
});
