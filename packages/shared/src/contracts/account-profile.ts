import { z } from 'zod';
import { displayNameSchema } from './auth';

/** What a person says about themselves on the platform. Asked once, editable afterwards. */
export const ACCOUNT_GOALS = ['ORGANIZE', 'PARTICIPATE', 'BOTH'] as const;
export const accountGoalSchema = z.enum(ACCOUNT_GOALS);
export type AccountGoal = z.infer<typeof accountGoalSchema>;

const required = (max: number) => z.string().trim().min(1).max(max);
/** An empty box means "nothing to say", stored as null. */
const optional = (max: number) => z.string().trim().max(max).transform((value) => value || null);

export const updateAccountProfileSchema = z.object({
  displayName: displayNameSchema,
  companyName: required(120),
  jobTitle: required(120),
  sector: optional(120),
  phone: required(30),
  country: required(80),
  city: required(80),
  bio: optional(600),
  websiteUrl: z
    .string()
    .trim()
    .max(300)
    .refine((value) => value === '' || /^https?:\/\/\S+\.\S+$/i.test(value), 'Enter a full address, starting with https://')
    .transform((value) => value || null),
  goal: accountGoalSchema,
});

export type UpdateAccountProfileRequest = z.input<typeof updateAccountProfileSchema>;
export type AccountProfileChanges = z.output<typeof updateAccountProfileSchema>;

export interface AccountProfile {
  displayName: string | null;
  companyName: string | null;
  jobTitle: string | null;
  sector: string | null;
  phone: string | null;
  country: string | null;
  city: string | null;
  bio: string | null;
  websiteUrl: string | null;
  goal: AccountGoal | null;
  completed: boolean;
}
