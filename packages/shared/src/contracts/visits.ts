import { z } from 'zod';
import { uuidSchema } from './common';

/** The public pages whose visits an organiser can follow. */
export const visitPageSchema = z.enum(['event', 'registration']);
export type VisitPage = z.infer<typeof visitPageSchema>;

export const recordVisitRequestSchema = z.object({
  /** Random identifier kept by the visitor's browser; it says nothing about the person. */
  visitorId: uuidSchema,
  page: visitPageSchema,
});
export type RecordVisitRequest = z.infer<typeof recordVisitRequestSchema>;

export interface EventVisitor {
  id: string;
  /** Known only when that browser registered to the event. */
  name: string | null;
  page: VisitPage;
  visits: number;
  lastSeenAt: string;
}

export interface EventVisitors {
  total: number;
  activeNow: number;
  visitors: EventVisitor[];
}
