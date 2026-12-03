import type {
  PlatformAccess,
  PlatformAuditEntry,
  PlatformDashboard,
} from '@event-platform/shared';
import type { PlatformDashboardRepository } from './platform-dashboard.repository';

type Totals = Awaited<ReturnType<PlatformDashboardRepository['totals']>>;
type Rows<K extends keyof PlatformDashboardRepository> = Awaited<ReturnType<PlatformDashboardRepository[K]>>;

const ERASED = '[erased]';

export function countsByStatus(rows: { status: string; _count: { _all: number } }[]): Record<string, number> {
  return Object.fromEntries(rows.map((row) => [row.status, row._count._all]));
}

const sum = (record: Record<string, number>): number => Object.values(record).reduce((a, b) => a + b, 0);

/** An erased person has no name left to show. */
export function participantName(firstName: string, lastName: string): string {
  return firstName === ERASED && lastName === ERASED ? '—' : `${firstName} ${lastName}`.trim();
}

export function toTotals(totals: Totals): PlatformDashboard['totals'] {
  const orgs = countsByStatus(totals.orgs);
  const events = countsByStatus(totals.events);
  const registrations = countsByStatus(totals.registrations);
  return {
    organizations: { total: sum(orgs), active: orgs.ACTIVE ?? 0, suspended: orgs.SUSPENDED ?? 0 },
    members: totals.members,
    events: { total: sum(events), byStatus: events },
    registrations: { total: sum(registrations), byStatus: registrations },
    participants: totals.participants,
    checkedIn: totals.checkedIn,
  };
}

export function toEvents(rows: Rows<'liveEvents'> | Rows<'eventsPage'>['rows']): PlatformDashboard['liveEvents'] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    status: row.status,
    startsAt: row.startsAt.toISOString(),
    organizationName: row.organization.name,
    organizationSlug: row.organization.slug,
    registrations: row._count.registrations,
  }));
}

export function toRecentRegistrations(rows: Rows<'recentRegistrations'>): PlatformDashboard['recentRegistrations'] {
  return rows.map((row) => ({
    id: row.id,
    displayName: participantName(row.person.firstName, row.person.lastName),
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    eventName: row.event.name,
    organizationName: row.organization.name,
    organizationSlug: row.organization.slug,
  }));
}

export function toTopOrganizations(rows: Rows<'topOrganizations'>): PlatformDashboard['topOrganizations'] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    status: row.status,
    events: row._count.events,
    registrations: row._count.registrations,
  }));
}

export function toAuditEntries(rows: Rows<'recentActivity'>): PlatformAuditEntry[] {
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    action: row.action,
    targetType: row.targetType,
    organizationId: row.organizationId,
    organizationName: row.organization?.name ?? null,
    organizationSlug: row.organization?.slug ?? null,
    actorEmail: row.actor?.email ?? null,
  }));
}

export function toAccess(
  admins: Awaited<ReturnType<PlatformDashboardRepository['platformAdmins']>>,
  organizations: Rows<'organizationAdmins'>,
): PlatformAccess {
  return {
    platformAdmins: admins.map((admin) => ({ ...admin })),
    organizations: organizations.map((org) => ({
      id: org.id,
      name: org.name,
      slug: org.slug,
      status: org.status,
      memberCount: org._count.members,
      admins: org.members.map((member) => ({
        email: member.user.email,
        displayName: member.user.displayName,
        status: member.status,
      })),
    })),
  };
}
