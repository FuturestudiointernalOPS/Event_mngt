import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EventDetail } from '@event-platform/shared';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { eventStaffApi } from '@/services/event-staff.api';
import { CheckInButton } from './CheckInButton';

vi.mock('@/services/event-staff.api', () => ({ eventStaffApi: { list: vi.fn(), add: vi.fn(), remove: vi.fn() } }));

const event = { slug: 'expo', enabledModules: ['checkin'] } as unknown as EventDetail;

describe('CheckInButton', () => {
  afterEach(cleanup);

  it('opens a pop-up that invites an agent by e-mail only, and closes with Escape', async () => {
    vi.mocked(eventStaffApi.list).mockResolvedValue([]);
    vi.mocked(eventStaffApi.add).mockResolvedValue({ id: 'i1', kind: 'INVITED', email: 'door@example.org', displayName: null, expiresAt: null });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <MemoryRouter>
            <CheckInButton slug="org" eventId="e1" event={event} can={() => true} />
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Entries on the day|Entrées le jour J/ }));
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'door@example.org' } });
    expect(screen.queryByRole('combobox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Send invitation|Envoyer l/ }));
    await waitFor(() => expect(eventStaffApi.add).toHaveBeenCalledWith('org', 'e1', 'door@example.org'));

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
