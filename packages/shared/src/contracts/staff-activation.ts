import { z } from 'zod';
import { emailSchema, passwordSchema } from './auth';

/**
 * Opening a team invitation without being signed in.
 *
 * A check-in agent only needs an account to reach the scanner: the link proves the e-mail
 * address, so choosing a password is the whole sign-up. Other invitations keep the usual
 * account creation.
 */
export const invitationActivationSchema = z.enum([
  /** Check-in agent without a usable account yet: choose a password. */
  'SET_PASSWORD',
  /** The address already has an account: sign in, then accept. */
  'SIGN_IN',
  /** Any other team invitation. */
  'STANDARD',
]);

export type InvitationActivation = z.infer<typeof invitationActivationSchema>;

export const invitationPreviewSchema = z.object({
  email: emailSchema,
  organizationName: z.string(),
  eventName: z.string().nullable(),
  activation: invitationActivationSchema,
});

export type InvitationPreview = z.infer<typeof invitationPreviewSchema>;

export const activateStaffRequestSchema = z.object({ password: passwordSchema });

export type ActivateStaffRequest = z.infer<typeof activateStaffRequestSchema>;

export const activateStaffResponseSchema = z.object({
  /** The address to sign in with. */
  email: emailSchema,
  organizationSlug: z.string(),
  eventSlug: z.string(),
});

export type ActivateStaffResponse = z.infer<typeof activateStaffResponseSchema>;
