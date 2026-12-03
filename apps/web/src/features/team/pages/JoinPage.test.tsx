import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { pendingInvitationPath } from '@/lib/pending-invitation';
import { useSessionStore } from '@/stores/session.store';
import JoinPage from './JoinPage';

describe('JoinPage', () => {
  beforeEach(() => useSessionStore.setState({ status: 'anonymous', sessionReady: true, user: null } as never));
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('keeps the invitation while somebody new creates an account (regression: it was lost)', async () => {
    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/invitation?token=abc123']}>
          <Routes>
            <Route path="/invitation" element={<JoinPage />} />
            <Route path="/creer-un-compte" element={<p>register page</p>} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );

    await waitFor(() => expect(pendingInvitationPath()).toBe('/invitation?token=abc123'));
    fireEvent.click(screen.getByRole('link', { name: /Create|Créer/ }));
    expect(screen.getByText('register page')).toBeDefined();
    expect(pendingInvitationPath()).toBe('/invitation?token=abc123');
  });

  it('ignores a saved path that is not an invitation, or too old', () => {
    localStorage.setItem('pending-invitation', JSON.stringify({ path: 'https://evil.example', at: Date.now() }));
    expect(pendingInvitationPath()).toBeNull();
    localStorage.setItem('pending-invitation', JSON.stringify({ path: '/invitation?token=a', at: 0 }));
    expect(pendingInvitationPath()).toBeNull();
  });
});
