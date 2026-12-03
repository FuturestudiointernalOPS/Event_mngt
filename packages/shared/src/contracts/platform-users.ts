import { z } from 'zod';
import { paginationQuerySchema, uuidSchema } from './common';

/**
 * Platform user administration: every account on the platform, regardless of organisation.
 * Only platform administrators can call these routes.
 */
export const platformUserStatusSchema = z.enum(['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED']);

export const listPlatformUsersQuerySchema = paginationQuerySchema.pick({ page: true, pageSize: true }).extend({
  search: z.string().trim().min(1).max(120).optional(),
  status: platformUserStatusSchema.optional(),
  /** `admin` = platform administrators only; `member` = everyone else. */
  kind: z.enum(['admin', 'member']).optional(),
});
export type ListPlatformUsersQuery = z.infer<typeof listPlatformUsersQuerySchema>;

export const platformUserSummarySchema = z.object({
  id: uuidSchema,
  email: z.string(),
  displayName: z.string().nullable(),
  status: platformUserStatusSchema,
  isPlatformAdmin: z.boolean(),
  emailVerified: z.boolean(),
  mfaEnabled: z.boolean(),
  organizationCount: z.number().int().min(0),
  lastActiveAt: z.string().nullable(),
  createdAt: z.string(),
});
export type PlatformUserSummary = z.infer<typeof platformUserSummarySchema>;

export const platformUserMembershipSchema = z.object({
  organizationId: uuidSchema,
  organizationName: z.string(),
  organizationSlug: z.string(),
  roleKey: z.string(),
  roleName: z.string(),
  status: z.string(),
});

export const platformUserDetailSchema = platformUserSummarySchema.extend({
  activeSessions: z.number().int().min(0),
  memberships: z.array(platformUserMembershipSchema),
});
export type PlatformUserDetail = z.infer<typeof platformUserDetailSchema>;

export const updatePlatformUserStatusRequestSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
  reason: z.string().trim().max(500).optional(),
});
export type UpdatePlatformUserStatusRequest = z.infer<typeof updatePlatformUserStatusRequestSchema>;

export const setPlatformAdminRequestSchema = z.object({ isPlatformAdmin: z.boolean() });
export type SetPlatformAdminRequest = z.infer<typeof setPlatformAdminRequestSchema>;

/** Deleting is irreversible: the admin must retype the e-mail address of the account. */
export const deletePlatformUserRequestSchema = z.object({
  confirmEmail: z.string().trim().min(3).max(320),
  /** Allow deleting an account that is the only administrator of an organisation. */
  force: z.boolean().optional(),
});
export type DeletePlatformUserRequest = z.infer<typeof deletePlatformUserRequestSchema>;

/** Deleting an organisation is irreversible and only allowed once it is suspended. */
export const deletePlatformOrganizationRequestSchema = z.object({
  confirmSlug: z.string().trim().min(2).max(80),
});
export type DeletePlatformOrganizationRequest = z.infer<typeof deletePlatformOrganizationRequestSchema>;
