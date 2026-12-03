import type { PlatformUserDetail, PlatformUserSummary } from '@event-platform/shared';
import type { PlatformUserRow } from './platform-users.repository';

export function toPlatformUserSummary(row: PlatformUserRow, organizationCount: number): PlatformUserSummary {
  const lastActive = row.sessions[0]?.lastUsedAt ?? row.sessions[0]?.createdAt ?? null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    status: row.status,
    isPlatformAdmin: row.isPlatformAdmin,
    emailVerified: row.emailVerifiedAt !== null,
    mfaEnabled: row.mfaEnabledAt !== null,
    organizationCount,
    lastActiveAt: lastActive ? lastActive.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toPlatformUserDetail(
  row: PlatformUserRow,
  memberships: Array<{
    organizationId: string;
    status: string;
    organization: { name: string; slug: string };
    role: { key: string; name: string };
  }>,
  activeSessions: number,
): PlatformUserDetail {
  return {
    ...toPlatformUserSummary(row, memberships.length),
    activeSessions,
    memberships: memberships.map((m) => ({
      organizationId: m.organizationId,
      organizationName: m.organization.name,
      organizationSlug: m.organization.slug,
      roleKey: m.role.key,
      roleName: m.role.name,
      status: m.status,
    })),
  };
}
