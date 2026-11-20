import { z } from 'zod';

/**
 * The public data wall of an event: aggregated, anonymised live counts only. Nothing here
 * identifies a person; it can safely be shown on a screen at the venue.
 */
export const eventWallSchema = z.object({
  event: z.object({ name: z.string(), slug: z.string() }),
  generatedAt: z.string(),
  registrations: z.number().int().min(0),
  checkedIn: z.number().int().min(0),
  meetings: z.number().int().min(0),
  introductions: z.object({
    requested: z.number().int().min(0),
    introduced: z.number().int().min(0),
  }),
  outcomes: z.number().int().min(0),
});

export type EventWall = z.infer<typeof eventWallSchema>;
