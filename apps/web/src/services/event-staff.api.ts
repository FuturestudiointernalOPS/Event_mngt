import type { EventStaffEntry } from '@event-platform/shared';
import { apiRequest } from './api-client';

const staff = (slug: string, eventId: string): string => `/api/v1/workspaces/${slug}/events/${eventId}/staff`;

export const eventStaffApi = {
  list: (slug: string, eventId: string) => apiRequest<EventStaffEntry[]>(staff(slug, eventId)),
  add: (slug: string, eventId: string, email: string) =>
    apiRequest<EventStaffEntry>(staff(slug, eventId), { method: 'POST', body: { email } }),
  remove: (slug: string, eventId: string, id: string) =>
    apiRequest<void>(`${staff(slug, eventId)}/${id}`, { method: 'DELETE' }),
};
