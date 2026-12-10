import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import * as calendar from '@/lib/calendar';
import { EventActions } from './EventActions';

describe('EventActions', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('writes the registration number, the location and the meeting link in the calendar description', () => {
    const download = vi.spyOn(calendar, 'downloadIcs').mockImplementation(() => undefined);
    const event = { slug: 'expo', name: 'Expo', startsAt: '2026-12-20T09:00:00.000Z', endsAt: '2026-12-20T17:00:00.000Z', venueName: 'Hall A', venueAddress: 'Cotonou' };
    render(<I18nProvider><EventActions event={event as never} reference="EP-7WMZ3W" meetingUrl="https://meet.example.org/abc" /></I18nProvider>);

    fireEvent.click(screen.getByRole('button', { name: /Add to my calendar|Ajouter à mon agenda/ }));

    const file = download.mock.calls[0]![1];
    expect(file).toContain('LOCATION:Hall A\\, Cotonou');
    expect(file).toMatch(/DESCRIPTION:[^\r]*https:\/\/meet\.example\.org\/abc/);
    expect(file).toMatch(/DESCRIPTION:[^\r]*EP-7WMZ3W\\n[^\r]*Hall A\\, Cotonou/);
  });
});
