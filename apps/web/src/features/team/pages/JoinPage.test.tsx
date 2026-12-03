import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InvitationActivation } from '@event-platform/shared';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { pendingInvitationPath } from '@/lib/pending-invitation';
import { authApi } from '@/services/auth.api';
import { teamApi } from '@/services/team.api';
import { useSessionStore } from '@/stores/session.store';
import JoinPage from './JoinPage';

function open(activation: InvitationActivation) {
  vi.spyOn(teamApi, 'invitationPreview').mockResolvedValue({
    email: 'door@example.test', organizationName: 'Org', eventName: 'Fair', activation,
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider>
        <MemoryRouter initialEntries={['/invitation?token=abc123']}>
          <Routes>
            <Route path="/invitation" element={<JoinPage />} />
            <Route path="/creer-un-compte" element={<p>register page</p>} />
            <Route path="/organisation/org/evenements/fair/scanner" element={<p>scanner page</p>} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe('JoinPage', () => {
  beforeEach(() => useSessionStore.setState({ status: 'anonymous', sessionReady: true, user: null } as never));
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('keeps the invitation while somebody new creates an account (regression: it was lost)', async () => {
    open('STANDARD');

    await waitFor(() => expect(pendingInvitationPath()).toBe('/invitation?token=abc123'));
    fireEvent.click(await screen.findByRole('link', { name: /Create|Créer/ }));
    expect(screen.getByText('register page')).toBeDefined();
    expect(pendingInvitationPath()).toBe('/invitation?token=abc123');
  });

  it('asks a new check-in agent for a password only, then opens the scanner', async () => {
    const activate = vi.spyOn(teamApi, 'activateStaff').mockResolvedValue({
      email: 'door@example.test', organizationSlug: 'org', eventSlug: 'fair',
    });
    const login = vi.spyOn(authApi, 'login').mockResolvedValue({} as never);
    open('SET_PASSWORD');

    const password = await screen.findByLabelText(/^(Password|Mot de passe)$/);
    expect(screen.queryByRole('link', { name: /Create|Créer/ })).toBeNull();
    fireEvent.change(password, { target: { value: 'a-long-password' } });
    fireEvent.change(screen.getByLabelText(/^Confirm/), { target: { value: 'a-long-password' } });
    fireEvent.click(screen.getByRole('button', { name: /scanner/i }));

    await screen.findByText('scanner page');
    expect(activate).toHaveBeenCalledWith('abc123', 'a-long-password');
    expect(login).toHaveBeenCalledWith({ email: 'door@example.test', password: 'a-long-password' });
    expect(pendingInvitationPath()).toBeNull();
  });

  it('sends nothing while the two passwords differ', async () => {
    const activate = vi.spyOn(teamApi, 'activateStaff');
    open('SET_PASSWORD');

    fireEvent.change(await screen.findByLabelText(/^(Password|Mot de passe)$/), { target: { value: 'a-long-password' } });
    fireEvent.change(screen.getByLabelText(/^Confirm/), { target: { value: 'another-password' } });
    fireEvent.click(screen.getByRole('button', { name: /scanner/i }));

    expect(screen.getByRole('alert')).toBeDefined();
    expect(activate).not.toHaveBeenCalled();
  });

  it('ignores a saved path that is not an invitation, or too old', () => {
    localStorage.setItem('pending-invitation', JSON.stringify({ path: 'https://evil.example', at: Date.now() }));
    expect(pendingInvitationPath()).toBeNull();
    localStorage.setItem('pending-invitation', JSON.stringify({ path: '/invitation?token=a', at: 0 }));
    expect(pendingInvitationPath()).toBeNull();
  });
});
