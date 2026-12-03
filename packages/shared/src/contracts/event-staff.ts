import { z } from 'zod';
import { emailSchema } from './auth';
import { uuidSchema } from './common';

/** Check-in agents of one event: people who may scan its badges, and nothing else. */
export const addEventStaffRequestSchema = z.object({ email: emailSchema });
export type AddEventStaffRequest = z.infer<typeof addEventStaffRequestSchema>;

export const eventStaffSchema = z.object({
  /** The assignment id, or the invitation id while the person has not accepted. */
  id: uuidSchema,
  kind: z.enum(['MEMBER', 'INVITED']),
  email: z.string(),
  displayName: z.string().nullable(),
  /** When the invitation stops working; null once accepted. */
  expiresAt: z.string().nullable(),
});
export type EventStaffEntry = z.infer<typeof eventStaffSchema>;
