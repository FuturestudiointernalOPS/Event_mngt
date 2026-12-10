import { API_PATHS, type EventVisitors, type RecordVisitRequest } from '@event-platform/shared';
import { apiRequest } from './api-client';

export const visitsApi = {
  record: (eventSlug: string, payload: RecordVisitRequest) =>
    apiRequest<void>(API_PATHS.publicEvents.visits(eventSlug), { method: 'POST', body: payload }),
  list: (slug: string, eventId: string) =>
    apiRequest<EventVisitors>(`/api/v1/workspaces/${slug}/events/${eventId}/visits`),
};
