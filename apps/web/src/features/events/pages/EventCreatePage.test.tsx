import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { eventsApi } from '@/services/events.api';
import EventCreatePage from './EventCreatePage';

describe('EventCreatePage', () => {
  it('says that the end is before the start (regression: only "some fields need attention")', async () => {
    const create = vi.spyOn(eventsApi, 'create');
    const { container } = render(
      // A data router, as in the app: the unsaved-changes guard needs it.
      <I18nProvider>
        <RouterProvider router={createMemoryRouter([{ path: '/', element: <EventCreatePage /> }])} />
      </I18nProvider>,
    );
    // Dates are held by the calendar's hidden input, found by its form name.
    const type = (id: string, value: string) =>
      fireEvent.change(container.querySelector(`input[name="${id}"], input#${id}`)!, { target: { value } });

    type('name', 'Salon');
    type('startsAt', '2026-11-01T11:06');
    type('endsAt', '2026-10-26T11:06');
    fireEvent.submit(container.querySelector('form')!);

    // Under the field and again next to the button.
    expect(await screen.findAllByText(/end must be after the start|fin doit être après le début/i)).toHaveLength(2);
    expect(create).not.toHaveBeenCalled();
  });
});
