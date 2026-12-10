/** A demo workspace with its roles, and one staff account per system role. */
import {
  ALL_PERMISSIONS,
  DEFAULT_BRANDING,
  ORGANIZATION_CAPABILITY_KEYS,
  SYSTEM_ROLE_TEMPLATES,
} from '@event-platform/shared';
import { type PrismaClient } from '../../src/database/prisma-client';
import { accountsOf, type DemoOrganization } from './catalogue';
import { demoId, insert } from './keep';

export async function seedWorkspace(prisma: PrismaClient, org: DemoOrganization): Promise<string> {
  const organization = await prisma.organization.upsert({
    where: { slug: org.slug },
    create: {
      id: demoId(`organization:${org.slug}`),
      slug: org.slug,
      name: org.name,
      settings: { create: { defaultLocale: 'fr', timeZone: 'Africa/Porto-Novo', description: `${org.name}, ${org.city}.` } },
      branding: { create: { ...DEFAULT_BRANDING, primaryColor: org.color } },
    },
    update: {},
  });
  const organizationId = organization.id;
  await insert(
    prisma.organizationCapability,
    ORGANIZATION_CAPABILITY_KEYS.map((capabilityKey) => ({ organizationId, capabilityKey })),
  );
  await insert(
    prisma.organizationRole,
    SYSTEM_ROLE_TEMPLATES.map((t) => ({ organizationId, key: t.key, name: t.name, description: t.description, isSystem: true })),
  );

  const permissions = await prisma.permission.findMany({ where: { key: { in: [...ALL_PERMISSIONS] } } });
  const permissionId = new Map(permissions.map((p) => [p.key, p.id]));
  const roles = await prisma.organizationRole.findMany({ where: { organizationId } });
  await insert(
    prisma.rolePermission,
    SYSTEM_ROLE_TEMPLATES.flatMap((template) => {
      const roleId = roles.find((r) => r.key === template.key)?.id;
      return template.permissions.flatMap((key) =>
        roleId && permissionId.has(key) ? [{ roleId, permissionId: permissionId.get(key) }] : [],
      );
    }),
  );
  return organizationId;
}

/** Returns the user ids by role key. Existing accounts keep their password. */
export async function seedAccounts(
  prisma: PrismaClient,
  organizationId: string,
  accounts: ReturnType<typeof accountsOf>,
  passwordHash: string,
): Promise<Record<string, string>> {
  await insert(
    prisma.user,
    accounts.map((a) => ({
      id: demoId(a.email),
      email: a.email,
      displayName: a.name,
      passwordHash,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    })),
  );
  const users = await prisma.user.findMany({ where: { email: { in: accounts.map((a) => a.email) } } });
  const roles = await prisma.organizationRole.findMany({ where: { organizationId } });
  const byRole: Record<string, string> = {};
  for (const account of accounts) byRole[account.role] = users.find((u) => u.email === account.email)!.id;
  await insert(
    prisma.organizationMember,
    accounts.map((a) => ({
      organizationId,
      userId: byRole[a.role],
      roleId: roles.find((r) => r.key === a.role)!.id,
      status: 'ACTIVE',
      joinedAt: new Date(),
    })),
  );
  return byRole;
}
