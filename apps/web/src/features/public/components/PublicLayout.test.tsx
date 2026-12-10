import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { useSessionStore } from '@/stores/session.store';
import { PublicLayout } from './PublicLayout';

const initial = useSessionStore.getState();
const links = (): string[] => {
  render(<QueryClientProvider client={new QueryClient()}><I18nProvider><MemoryRouter><PublicLayout><p>page</p></PublicLayout></MemoryRouter></I18nProvider></QueryClientProvider>);
  return screen.getAllByRole('link').map((link) => link.getAttribute('href') ?? '');
};

describe('PublicLayout', () => {
  afterEach(() => useSessionStore.setState(initial, true));

  it('offers a visitor to sign in or create a space', () => {
    useSessionStore.setState({ sessionReady: true });
    expect(links()).toEqual(expect.arrayContaining(['/connexion', '/creer-un-compte']));
  });

  it('shows no sign-in link that would vanish while the session is checked', () => {
    expect(links()).not.toContain('/connexion');
  });

  it('leads someone signed in to their space, never back to sign-in', () => {
    useSessionStore.setState({ sessionReady: true, status: 'authenticated', memberships: [{ organizationSlug: 'o', roleKey: 'owner' }] as never, user: null });
    const targets = links();
    expect(targets).toContain('/organisation/o');
    expect(targets).not.toContain('/connexion');
    expect(targets).not.toContain('/creer-un-compte');
    // ...and can still sign out, to use another account.
    expect(screen.getByRole('button', { name: /sign out|déconnexion/i })).toBeTruthy();
  });
});
