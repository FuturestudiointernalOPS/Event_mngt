import { z } from 'zod';
import { keySchema, paginationQuerySchema, uuidSchema } from './common';

/**
 * Registration submission and the staff read model.
 *
 * The public receipt deliberately carries no internal id: the per-event `reference` is
 * what the participant can quote back to the organiser.
 */

export const registrationStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'WAITLISTED',
  'CANCELLED',
]);

export type RegistrationStatus = z.infer<typeof registrationStatusSchema>;

export const registrationSourceSchema = z.enum(['PUBLIC', 'STAFF', 'IMPORT']);
export type RegistrationSource = z.infer<typeof registrationSourceSchema>;

export const registrationAnswerValueSchema = z.union([
  z.string().max(4000),
  z.array(z.string().max(400)).max(50),
  z.number(),
  z.boolean(),
]);

export type RegistrationAnswerValue = z.infer<typeof registrationAnswerValueSchema>;

export const submitRegistrationRequestSchema = z
  .object({
    email: z.email().max(254),
    firstName: z.string().trim().min(1).max(120),
    lastName: z.string().trim().min(1).max(120),
    phone: z.string().trim().min(3).max(40).optional(),
    organizationName: z.string().trim().max(180).optional(),
    jobTitle: z.string().trim().max(120).optional(),
    country: z.string().trim().max(80).optional(),
    categoryKey: keySchema.optional(),
    answers: z
      .array(
        z.object({
          fieldKey: keySchema,
          value: registrationAnswerValueSchema,
        }),
      )
      .max(60)
      .default([]),
    consents: z
      .array(
        z.object({
          key: keySchema,
          version: z.number().int().min(1),
          accepted: z.literal(true),
        }),
      )
      .max(20)
      .default([]),
  })
  .superRefine((value, ctx) => {
    const answerKeys = value.answers.map((answer) => answer.fieldKey);
    const consentKeys = value.consents.map((consent) => consent.key);

    for (const key of answerKeys) {
      if (answerKeys.filter((candidate) => candidate === key).length > 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['answers'],
          message: `Duplicate answer for "${key}"`,
        });
        break;
      }
    }

    for (const key of consentKeys) {
      if (consentKeys.filter((candidate) => candidate === key).length > 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['consents'],
          message: `Duplicate consent for "${key}"`,
        });
        break;
      }
    }
  });

export type SubmitRegistrationRequest = z.infer<typeof submitRegistrationRequestSchema>;

/** Anonymous confirmation: no ids, no answers, no other participants. */
export const registrationReceiptSchema = z.object({
  reference: z.string(),
  status: registrationStatusSchema,
  submittedAt: z.string(),
  duplicate: z.boolean(),
  badgeIssued: z.boolean(),
  /**
   * The QR payload of the badge just issued, so it can be downloaded at once. It opens no
   * personal data: the participant space also needs the registration id, never sent here.
   */
  badgeCode: z.string().optional(),
  /** Link to join an online or hybrid event: given to those who registered, not to visitors. */
  meetingUrl: z.string().optional(),
});

export type RegistrationReceipt = z.infer<typeof registrationReceiptSchema>;

/**
 * What a returning browser gets back for an event it registered to: its own confirmation,
 * with the name it typed. `null` when the browser is not recognised.
 */
export const recognizedRegistrationSchema = z.object({
  registration: z
    .object({
      receipt: registrationReceiptSchema,
      firstName: z.string(),
      lastName: z.string(),
      categoryKey: z.string().nullable(),
    })
    .nullable(),
});

export type RecognizedRegistration = z.infer<typeof recognizedRegistrationSchema>;

export const personSummarySchema = z.object({
  id: uuidSchema,
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  phone: z.string().nullable(),
  organizationName: z.string().nullable(),
  jobTitle: z.string().nullable(),
  country: z.string().nullable(),
});

export type PersonSummary = z.infer<typeof personSummarySchema>;

export const registrationSummarySchema = z.object({
  id: uuidSchema,
  reference: z.string(),
  status: registrationStatusSchema,
  source: registrationSourceSchema,
  submittedAt: z.string(),
  decidedAt: z.string().nullable(),
  person: personSummarySchema,
  category: z.object({ key: z.string(), name: z.string() }).nullable(),
  /** Present in the event's list, where the table shows one column per question. */
  answers: z.array(z.object({ fieldKey: z.string(), value: registrationAnswerValueSchema })).optional(),
});

export type RegistrationSummary = z.infer<typeof registrationSummarySchema>;

export const registrationDetailSchema = registrationSummarySchema.extend({
  answers: z.array(z.object({ fieldKey: z.string(), value: registrationAnswerValueSchema })),
  consents: z.array(
    z.object({
      key: z.string(),
      version: z.number().int(),
      acceptedAt: z.string(),
    }),
  ),
  badge: z
    .object({
      status: z.enum(['ISSUED', 'REVOKED']),
      issuedAt: z.string(),
    })
    .nullable(),
});

export type RegistrationDetail = z.infer<typeof registrationDetailSchema>;

export const listRegistrationsQuerySchema = paginationQuerySchema.extend({
  status: registrationStatusSchema.optional(),
  categoryKey: keySchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});

export type ListRegistrationsQuery = z.infer<typeof listRegistrationsQuerySchema>;

export const decideRegistrationRequestSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export type DecideRegistrationRequest = z.infer<typeof decideRegistrationRequestSchema>;
