import { z } from 'zod';
import { uuidSchema } from './common';

/**
 * The platform console's read models: one dashboard across every organisation, the global
 * audit log, and who has access where. All of them are read-only and platform-admin only.
 */
const counts = z.record(z.string(), z.number().int().min(0));

/** One event of any organisation, as the platform console lists it. */
export const platformEventSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  status: z.string(),
  startsAt: z.string(),
  organizationName: z.string(),
  organizationSlug: z.string(),
  registrations: z.number().int().min(0),
});
export type PlatformEvent = z.infer<typeof platformEventSchema>;

export const platformEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PlatformEventsQuery = z.infer<typeof platformEventsQuerySchema>;

export const platformDashboardSchema = z.object({
  generatedAt: z.string(),
  totals: z.object({
    organizations: z.object({
      total: z.number().int().min(0),
      active: z.number().int().min(0),
      suspended: z.number().int().min(0),
    }),
    members: z.number().int().min(0),
    events: z.object({ total: z.number().int().min(0), byStatus: counts }),
    registrations: z.object({ total: z.number().int().min(0), byStatus: counts }),
    participants: z.number().int().min(0),
    checkedIn: z.number().int().min(0),
  }),
  liveEvents: z.array(platformEventSchema),
  recentRegistrations: z.array(
    z.object({
      id: uuidSchema,
      displayName: z.string(),
      status: z.string(),
      createdAt: z.string(),
      eventName: z.string(),
      organizationName: z.string(),
      organizationSlug: z.string(),
    }),
  ),
  topOrganizations: z.array(
    z.object({
      id: uuidSchema,
      name: z.string(),
      slug: z.string(),
      status: z.string(),
      events: z.number().int().min(0),
      registrations: z.number().int().min(0),
    }),
  ),
  recentActivity: z.array(
    z.object({
      id: uuidSchema,
      createdAt: z.string(),
      action: z.string(),
      organizationName: z.string().nullable(),
      organizationSlug: z.string().nullable(),
      actorEmail: z.string().nullable(),
    }),
  ),
});
export type PlatformDashboard = z.infer<typeof platformDashboardSchema>;

export const platformAuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
  organizationId: uuidSchema.optional(),
  action: z.string().trim().min(1).max(80).optional(),
});
export type PlatformAuditQuery = z.infer<typeof platformAuditQuerySchema>;

export const platformAuditEntrySchema = z.object({
  id: uuidSchema,
  createdAt: z.string(),
  action: z.string(),
  targetType: z.string(),
  organizationId: uuidSchema.nullable(),
  organizationName: z.string().nullable(),
  organizationSlug: z.string().nullable(),
  actorEmail: z.string().nullable(),
});
export type PlatformAuditEntry = z.infer<typeof platformAuditEntrySchema>;

export const platformAccessSchema = z.object({
  platformAdmins: z.array(
    z.object({ id: uuidSchema, email: z.string(), displayName: z.string().nullable(), status: z.string() }),
  ),
  organizations: z.array(
    z.object({
      id: uuidSchema,
      name: z.string(),
      slug: z.string(),
      status: z.string(),
      memberCount: z.number().int().min(0),
      admins: z.array(
        z.object({ email: z.string(), displayName: z.string().nullable(), status: z.string() }),
      ),
    }),
  ),
});
export type PlatformAccess = z.infer<typeof platformAccessSchema>;
