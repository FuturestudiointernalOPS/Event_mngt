import {
  API_PATHS,
  type EventFormat,
  type PublicCatalogItem,
  type PublicRegistrationForm,
  type PublicShowcase,
  type RecognizedRegistration,
  type RegistrationReceipt,
  type SubmitRegistrationRequest,
} from '@event-platform/shared';
import { apiRequest, apiRequestWithMeta } from './api-client';
import type { Paged } from './events.api';

const pub = (eventSlug: string): string => `/api/v1/public/events/${eventSlug}`;

export const publicApi = {
  async catalog(filters: { search: string; format: EventFormat | ''; page: number; pageSize: number }): Promise<Paged<PublicCatalogItem>> {
    const query = new URLSearchParams({ page: String(filters.page), pageSize: String(filters.pageSize) });
    if (filters.search) query.set('search', filters.search);
    if (filters.format) query.set('format', filters.format);
    const envelope = await apiRequestWithMeta<PublicCatalogItem[]>(`${API_PATHS.publicEvents.catalog}?${query.toString()}`);
    return {
      items: envelope.data,
      page: filters.page,
      pageSize: filters.pageSize,
      total: envelope.meta.pagination?.total ?? envelope.data.length,
    };
  },
  form: (eventSlug: string) => apiRequest<PublicRegistrationForm>(`${pub(eventSlug)}/registration-form`),
  /** A fresh idempotency key per form instance makes a double click or retry safe. */
  register: (eventSlug: string, payload: SubmitRegistrationRequest, idempotencyKey: string) =>
    apiRequest<RegistrationReceipt>(`${pub(eventSlug)}/registrations`, {
      method: 'POST',
      body: payload,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
  /** This browser's own confirmation, if it already registered to the event. */
  myRegistration: (eventSlug: string) => apiRequest<RecognizedRegistration>(`${pub(eventSlug)}/my-registration`),
  forgetRegistration: (eventSlug: string) => apiRequest<void>(`${pub(eventSlug)}/my-registration`, { method: 'DELETE' }),
  showcase: (eventSlug: string) => apiRequest<PublicShowcase>(`${pub(eventSlug)}/showcase`),
};
