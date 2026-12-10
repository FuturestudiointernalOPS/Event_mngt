import {
  capabilitiesByModule,
  capabilitiesForPermissions,
  resolveEffectiveCapabilities,
  type CapabilityDefinition,
} from '@event-platform/shared';
import type {
  CapabilityAssignmentView,
  CapabilityCatalogueResponse,
  CapabilityDefinitionView,
  MemberCapabilitiesView,
  OrganizationCapabilitiesView,
  PlatformOrganizationSummary,
} from '@event-platform/shared';

/** Public metadata for one capability. Legacy permission names are not exposed. */
export function toCapabilityDefinitionView(
  definition: CapabilityDefinition,
): CapabilityDefinitionView {
  return {
    key: definition.key,
    module: definition.module,
    name: definition.name,
    description: definition.description,
    scope: definition.scope,
    requiresOrganizationEntitlement: definition.requiresOrganizationEntitlement,
    sensitive: definition.sensitive,
    destructive: definition.destructive,
    dependsOn: [...definition.dependsOn],
    status: definition.status,
  };
}

export function toCapabilityCatalogue(): CapabilityCatalogueResponse {
  return {
    modules: capabilitiesByModule().map((module) => ({
      key: module.key,
      name: module.name,
      description: module.description,
      // Account-scoped actions are not entitlements and cannot be assigned here.
      capabilities: module.capabilities
        .filter((definition) => definition.scope !== 'account')
        .map(toCapabilityDefinitionView),
    })),
  };
}

interface AssignmentSources {
  organization: readonly string[];
  role: readonly string[];
  direct: readonly string[];
}

/**
 * One capability annotated with every source that grants it. `available` is the set
 * dependencies are checked against: organisation entitlements for the platform view,
 * effective capabilities for the member view.
 */
export function toAssignmentViews(
  sources: AssignmentSources,
  available: readonly string[],
): CapabilityAssignmentView[] {
  const organization = new Set(sources.organization);
  const role = new Set(sources.role);
  const direct = new Set(sources.direct);
  const effective = new Set(
    resolveEffectiveCapabilities({
      organization: sources.organization,
      role: sources.role,
      direct: sources.direct,
    }),
  );
  const availableSet = new Set(available);

  return capabilitiesByModule().flatMap((module) =>
    module.capabilities
      .filter(
        (definition) =>
          definition.scope !== 'platform' && definition.scope !== 'account',
      )
      .map((definition) => ({
        ...toCapabilityDefinitionView(definition),
        organizationEntitled: organization.has(definition.key),
        roleGranted: role.has(definition.key),
        directGranted: direct.has(definition.key),
        effective: effective.has(definition.key),
        missingDependencies: definition.dependsOn.filter(
          (dependency) => !availableSet.has(dependency),
        ),
      })),
  );
}

export function toOrganizationCapabilitiesView(
  organization: { id: string; slug: string; name: string },
  organizationCapabilities: readonly string[],
): OrganizationCapabilitiesView {
  return {
    organization,
    capabilities: toAssignmentViews(
      { organization: organizationCapabilities, role: [], direct: [] },
      organizationCapabilities,
    ),
  };
}

export interface MemberCapabilityRow {
  id: string;
  userId: string;
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED';
  user: { email: string; displayName: string | null };
  role: {
    id: string;
    key: string;
    name: string;
    permissions: Array<{ permission: { key: string } }>;
  };
  capabilities: Array<{ capabilityKey: string }>;
}

export function toMemberCapabilitiesView(
  member: MemberCapabilityRow,
  organizationCapabilities: readonly string[],
): MemberCapabilitiesView {
  const roleCapabilities = capabilitiesForPermissions(
    member.role.permissions.map((entry) => entry.permission.key),
  );
  const directCapabilities = member.capabilities.map((entry) => entry.capabilityKey);
  const effectiveCapabilities = resolveEffectiveCapabilities({
    organization: organizationCapabilities,
    role: roleCapabilities,
    direct: directCapabilities,
  });

  return {
    member: {
      id: member.id,
      userId: member.userId,
      email: member.user.email,
      displayName: member.user.displayName,
      roleId: member.role.id,
      roleKey: member.role.key,
      roleName: member.role.name,
      status: member.status,
    },
    organizationCapabilities: [...organizationCapabilities].sort(),
    roleCapabilities: [...roleCapabilities].sort(),
    directCapabilities: [...directCapabilities].sort(),
    effectiveCapabilities,
    capabilities: toAssignmentViews(
      {
        organization: organizationCapabilities,
        role: roleCapabilities,
        direct: directCapabilities,
      },
      effectiveCapabilities,
    ),
  };
}

export function toPlatformOrganizationSummary(row: {
  id: string;
  slug: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED';
  _count: { capabilities: number };
}): PlatformOrganizationSummary {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    status: row.status,
    capabilityCount: row._count.capabilities,
  };
}

/**
 * The "my capabilities" view of a platform administrator who entered a workspace as support.
 * There is no membership row, so the member block is built from the account itself.
 */
export function toSupportCapabilitiesView(
  user: { id: string; email: string; displayName: string | null },
  access: {
    organizationCapabilities: readonly string[];
    roleCapabilities: readonly string[];
    capabilities: readonly string[];
  },
  role: { key: string; name: string },
): MemberCapabilitiesView {
  return {
    member: {
      id: user.id,
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      roleId: user.id,
      roleKey: role.key,
      roleName: role.name,
      status: 'ACTIVE',
    },
    organizationCapabilities: [...access.organizationCapabilities].sort(),
    roleCapabilities: [...access.roleCapabilities].sort(),
    directCapabilities: [],
    effectiveCapabilities: [...access.capabilities],
    capabilities: toAssignmentViews(
      {
        organization: access.organizationCapabilities,
        role: access.roleCapabilities,
        direct: [],
      },
      access.capabilities,
    ),
  };
}
