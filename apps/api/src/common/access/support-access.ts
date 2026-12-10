import {
  SYSTEM_ROLES,
  SYSTEM_ROLE_TEMPLATES,
  permissionsForCapabilities,
  resolveEffectiveCapabilities,
} from '@event-platform/shared';
import type { TenantAccess } from '../types/authenticated-user';

/** The role key shown for a platform administrator who entered a workspace as support. */
export const SUPPORT_ROLE_KEY = 'platform_support';

/**
 * Access of a platform administrator who is not a member: the organisation administrator's
 * capabilities, still limited by what the organisation is entitled to. There is no membership
 * row, so the membership id is a fixed marker, never a real identifier.
 */
export function toSupportAccess(
  organizationId: string,
  organizationCapabilities: readonly string[],
): TenantAccess {
  const roleCapabilities =
    SYSTEM_ROLE_TEMPLATES.find((template) => template.key === SYSTEM_ROLES.organisationAdmin)
      ?.capabilities ?? [];
  const capabilities = resolveEffectiveCapabilities({
    organization: organizationCapabilities,
    role: roleCapabilities,
    direct: [],
  });

  return {
    organizationId,
    membershipId: SUPPORT_ROLE_KEY,
    roleKey: SUPPORT_ROLE_KEY,
    capabilities,
    organizationCapabilities: [...organizationCapabilities],
    roleCapabilities: [...roleCapabilities],
    directCapabilities: [],
    permissions: permissionsForCapabilities(capabilities),
    support: true,
  };
}
