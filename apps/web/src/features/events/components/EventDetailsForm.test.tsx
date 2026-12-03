import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EventDetail } from '@event-platform/shared';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { eventAdminApi } from '@/services/event-admin.api';
import { EventDetailsForm } from './EventDetailsForm';

const show = () => {
  const router = createMemoryRouter([{ path: '/', element: <EventDetailsForm slug="org" event={event} onSaved={() => undefined} /> }]);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider><RouterProvider router={router} /></I18nProvider>
    </QueryClientProvider>,
  );
};

const event = { id: 'e1', name: 'Expo', description: null, venueName: 'Hall', venueAddress: null } as unknown as EventDetail;

describe('EventDetailsForm', () => {
  afterEach(cleanup);

  it('keeps fields locked until their pencil is pressed, then saves and locks them again', async () => {
    const update = vi.spyOn(eventAdminApi, 'update').mockResolvedValue({ ...event, venueName: 'Dome' } as EventDetail);
    show();
    const venue = screen.getByDisplayValue('Hall') as HTMLInputElement;
    expect([...document.querySelectorAll('input, textarea')].every((control) => (control as HTMLInputElement).readOnly)).toBe(true);
    expect(screen.queryByRole('button', { name: /^(Save|Enregistrer)/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /(Edit|Modifier).*(Venue|Lieu)/ }));
    expect(venue.readOnly).toBe(false);
    expect((screen.getByDisplayValue('Expo') as HTMLInputElement).readOnly).toBe(true);

    fireEvent.change(venue, { target: { value: 'Dome' } });
    fireEvent.click(screen.getByRole('button', { name: /^(Save|Enregistrer)/ }));

    await waitFor(() => expect(update).toHaveBeenCalledWith('org', 'e1', { name: 'Expo', description: '', venueName: 'Dome', venueAddress: '' }));
    await waitFor(() => expect((screen.getByDisplayValue(/Hall|Dome/) as HTMLInputElement).readOnly).toBe(true));
  });

  it('locks a field again when it is left unchanged, or abandoned (regression: stayed editable)', () => {
    show();
    const name = screen.getByDisplayValue('Expo') as HTMLInputElement;
    const pencil = () => screen.getByRole('button', { name: /^(Edit|Modifier :).*(Event name|Nom)/ });

    fireEvent.click(pencil());
    expect(name.readOnly).toBe(false);
    fireEvent.blur(name);
    expect(name.readOnly).toBe(true);

    fireEvent.click(pencil());
    fireEvent.change(name, { target: { value: 'Other' } });
    fireEvent.click(screen.getByRole('button', { name: /^(Stop editing|Ne plus modifier)/ }));
    expect(name.readOnly).toBe(true);
    expect(name.value).toBe('Expo');
  });
});
