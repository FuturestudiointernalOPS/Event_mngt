import { z } from 'zod';
import { paginationQuerySchema } from './common';
import { eventFormatSchema, type EventFormat } from './events';

/** Query of the anonymous catalogue of upcoming public events. */
export const publicCatalogQuerySchema = paginationQuerySchema.pick({ page: true, pageSize: true }).extend({
  search: z.string().trim().min(1).max(120).optional(),
  format: eventFormatSchema.optional(),
});

export type PublicCatalogQuery = z.infer<typeof publicCatalogQuerySchema>;

/** Only what a visitor may see: no internal identifier, no member, no figure. */
export interface PublicCatalogItem {
  slug: string;
  name: string;
  organizationName: string;
  format: EventFormat;
  timeZone: string;
  startsAt: string;
  endsAt: string;
  venueName: string | null;
  bannerUrl: string | null;
}
