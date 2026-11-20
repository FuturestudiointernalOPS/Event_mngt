import { z } from 'zod';
import { uuidSchema } from './common';

/**
 * Post-event outcomes: what the village achieved and for whom (funding, pilots,
 * partnerships, mentorship), recorded against an event so editions can be compared.
 */
export const outcomeKindSchema = z.enum(['FUNDING', 'PILOT', 'PARTNERSHIP', 'MENTORSHIP', 'OTHER']);
export type OutcomeKind = z.infer<typeof outcomeKindSchema>;

export const outcomeSchema = z.object({
  id: uuidSchema,
  kind: outcomeKindSchema,
  title: z.string(),
  profileId: uuidSchema.nullable(),
  profileName: z.string().nullable(),
  amountCents: z.number().int().min(0).nullable(),
  currency: z.string().nullable(),
  notes: z.string().nullable(),
  occurredOn: z.string().nullable(),
  createdAt: z.string(),
});
export type Outcome = z.infer<typeof outcomeSchema>;

const fields = {
  kind: outcomeKindSchema,
  title: z.string().trim().min(2).max(200),
  profileId: uuidSchema.nullish(),
  amountCents: z.number().int().min(0).max(100_000_000_000).nullish(),
  currency: z.string().trim().toUpperCase().length(3).nullish(),
  notes: z.string().trim().max(2000).nullish(),
  occurredOn: z.iso.date().nullish(),
};

export const createOutcomeRequestSchema = z
  .object(fields)
  .refine((value) => value.amountCents == null || value.currency != null, {
    message: 'A currency is required with an amount',
    path: ['currency'],
  });
export type CreateOutcomeRequest = z.infer<typeof createOutcomeRequestSchema>;

export const updateOutcomeRequestSchema = z.object(fields).partial();
export type UpdateOutcomeRequest = z.infer<typeof updateOutcomeRequestSchema>;

export const outcomeSummarySchema = z.object({
  kind: outcomeKindSchema,
  count: z.number().int().min(0),
  amountCents: z.number().int().min(0),
});
export type OutcomeSummary = z.infer<typeof outcomeSummarySchema>;

export const outcomeListSchema = z.object({
  items: z.array(outcomeSchema),
  summary: z.array(outcomeSummarySchema),
});
export type OutcomeList = z.infer<typeof outcomeListSchema>;
