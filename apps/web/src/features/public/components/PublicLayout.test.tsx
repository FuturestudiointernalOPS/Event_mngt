import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { useSessionStore } from '@/stores/session.store';
import { PublicLayout } from './PublicLayout';

const initial = useSessionStore.getState();
const links = (): string[] => {
  render(<I18nProvider><MemoryRouter><PublicLayout><p>page</p></PublicLayout></MemoryRouter></I18nProvider>);
  return screen.getAllByRole('link').map((link) => link.getAttribute('href') ?? '');
};

describe('PublicLayout', () => {
  afterEach(() => useSessionStore.setState(initial, true));

  it('offers a visitor to sign in or create a space', () => {
    expect(links()).toEqual(expect.arrayContaining(['/connexion', '/creer-un-compte']));
  });

  it('leads someone signed in to their space, never back to sign-in', () => {
    useSessionStore.setState({ status: 'authenticated', memberships: [{ organizationSlug: 'o', roleKey: 'owner' }] as never, user: null });
    const targets = links();
    expect(targets).toContain('/organisation/o');
    expect(targets).not.toContain('/connexion');
    expect(targets).not.toContain('/creer-un-compte');
  });
});
