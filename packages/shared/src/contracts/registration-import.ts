import { z } from 'zod';
import { keySchema } from './common';
import { registrationAnswerValueSchema } from './registrations';

/** One request imports a small batch, so that a long list never times out. */
export const IMPORT_BATCH_SIZE = 25;

export const importRegistrationRowSchema = z.object({
  email: z.email().max(254),
  firstName: z.string().trim().min(1).max(120),
  lastName: z.string().trim().max(120).default(''),
  phone: z.string().trim().min(3).max(40).optional(),
  answers: z.array(z.object({ fieldKey: keySchema, value: registrationAnswerValueSchema })).max(60).default([]),
});
export type ImportRegistrationRow = z.infer<typeof importRegistrationRowSchema>;

export const importRegistrationsRequestSchema = z.object({
  rows: z.array(importRegistrationRowSchema).min(1).max(IMPORT_BATCH_SIZE),
  /** E-mail each imported person their badge. Off unless the organiser asks. */
  sendBadges: z.boolean().default(false),
});
export type ImportRegistrationsRequest = z.infer<typeof importRegistrationsRequestSchema>;

export const importOutcomeSchema = z.object({
  email: z.string(),
  status: z.enum(['CREATED', 'DUPLICATE', 'REJECTED']),
  message: z.string().nullable(),
});
export type ImportOutcome = z.infer<typeof importOutcomeSchema>;
