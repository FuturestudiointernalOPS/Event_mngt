import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { platformApi } from '@/services/platform.api';
import { PlatformDashboardView } from './PlatformDashboardView';

describe('PlatformDashboardView', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('leads from every number to where it is detailed', async () => {
    vi.spyOn(platformApi, 'dashboard').mockResolvedValue({
      totals: { organizations: { total: 2, active: 2, suspended: 0 }, members: 2, events: { total: 2, byStatus: {} }, registrations: { total: 2, byStatus: {} }, participants: 2, checkedIn: 0 },
      liveEvents: [], recentRegistrations: [], topOrganizations: [], recentActivity: [],
    } as never);
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider><MemoryRouter><PlatformDashboardView /></MemoryRouter></I18nProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('link', { name: /Organi[sz]ations/ })).toHaveProperty('href', expect.stringContaining('onglet=organisations'));
    expect(screen.getByRole('link', { name: /Active members|Membres actifs/ })).toHaveProperty('href', expect.stringContaining('onglet=utilisateurs'));
    const buttons = screen.getAllByRole('button', { name: /^(Events|Événements|Registrations|Inscriptions|Participants|Checked in|Entrées|Présents)/ });
    expect(buttons).toHaveLength(3);
    expect(screen.getByRole('link', { name: /Show all|Tout afficher/ })).toHaveProperty('href', expect.stringContaining('onglet=evenements'));
    expect(screen.getByRole('link', { name: /^(Events|Événements)/ })).toHaveProperty('href', expect.stringContaining('onglet=evenements'));
    fireEvent.click(buttons[0]!);
    expect(scroll).toHaveBeenCalled();
    expect(document.activeElement?.id).toBe('plat-registrations');
  });
});
