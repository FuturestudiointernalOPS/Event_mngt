import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { OrganizationsView } from './OrganizationsView';

vi.mock('@/services/platform.api', () => ({
  platformApi: {
    overview: vi.fn().mockResolvedValue({
      total: 1,
      items: [{ id: 'o1', slug: 'techbot', name: 'techbot', status: 'ACTIVE', memberCount: 1, eventCount: 1, registrationCount: 0, createdAt: '2026-12-01T00:00:00.000Z' }],
    }),
    modules: vi.fn().mockResolvedValue({ modules: [] }),
  },
}));
vi.mock('./OrganizationEntitlements', () => ({ OrganizationEntitlements: () => null }));

describe('OrganizationsView', () => {
  afterEach(cleanup);

  // The panel opens under the whole table: without scrolling, the button looked dead.
  it('brings the features panel into view when its button is pressed', async () => {
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <OrganizationsView />
        </I18nProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: /^(Features|Fonctions|Fonctionnalités)$/ }));

    const heading = screen.getByRole('heading', { name: /techbot/ });
    expect(scrolled.some((element) => element.contains(heading))).toBe(true);
  });
});
