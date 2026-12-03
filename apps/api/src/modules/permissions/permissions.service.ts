import { Injectable } from '@nestjs/common';
import { AppException } from '../../common/app-exception';
import type { TenantAccess } from '../../common/types/authenticated-user';
import { MemberStatus, OrganizationStatus } from '../../database/prisma-client';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';
import { SYSTEM_ROLES } from '@event-platform/shared';
import { toSupportAccess } from '../../common/access/support-access';
import { EventScopeRepository } from './event-scope.repository';
import { toTenantAccess } from './permissions.mapper';

type WorkspaceFilter = { organizationId: string } | { organization: { slug: string } };

/**
 * Tenant resolution and capability evaluation.
 *
 * `resolveTenantAccess*` is the only place where a workspace identifier from the
 * request becomes an organisation id. The member's role permissions, direct capability
 * grants and organisation entitlements are read on every request, so role changes,
 * direct grants and entitlement revocation apply immediately.
 *
 * Resolution runs in the user-scoped bootstrap transaction: it must work before tenant
 * context exists, and row-level security only exposes this caller's own memberships,
 * direct grants and organisation entitlements there. See WP-01 and docs/03.
 */
@Injectable()
export class PermissionsService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly eventScopes: EventScopeRepository,
  ) {}

  /**
   * `platformAdmin` lets a platform administrator who is not a member of the workspace in
   * as support (docs/03). A member keeps their own role; only a missing membership falls
   * back to support access, and only for a verified platform administrator.
   */
  async resolveTenantAccessBySlug(
    userId: string,
    slug: string,
    platformAdmin = false,
  ): Promise<TenantAccess> {
    try {
      return await this.resolveMemberAccess(userId, { organization: { slug } });
    } catch (error) {
      if (platformAdmin && isMembershipRequired(error)) {
        return this.resolveSupportAccess(userId, slug);
      }
      throw error;
    }
  }

  /** Any organisation, whatever its status: support must be able to look at a suspended one. */
  private resolveSupportAccess(userId: string, slug: string): Promise<TenantAccess> {
    return this.tenantTransaction.withPlatformAdmin(userId, async (tx) => {
      const organization = await tx.organization.findFirst({
        where: { slug },
        select: { id: true, capabilities: { select: { capabilityKey: true } } },
      });

      if (!organization) {
        throw membershipRequired();
      }

      return toSupportAccess(
        organization.id,
        organization.capabilities.map((entry) => entry.capabilityKey),
      );
    });
  }

  resolveTenantAccessById(userId: string, organizationId: string): Promise<TenantAccess> {
    return this.resolveMemberAccess(userId, { organizationId });
  }

  /**
   * Every tenant request pays for this, and the database is remote: one transaction and
   * one read, plus one for the events of a check-in agent.
   */
  private resolveMemberAccess(userId: string, workspace: WorkspaceFilter): Promise<TenantAccess> {
    return this.tenantTransaction.withUserScope(userId, async (tx) => {
      const access = await this.loadAccess(tx, userId, workspace);
      return this.withEventScope(tx, access);
    });
  }

  /** A check-in agent only reaches the events they were added to. */
  private async withEventScope(tx: TenantPrismaClient, access: TenantAccess): Promise<TenantAccess> {
    if (access.roleKey !== SYSTEM_ROLES.checkInStaff) return access;
    await this.tenantTransaction.addOrganizationScope(tx, access.organizationId);
    const eventScope = await this.eventScopes.eventsOfMember(tx, access.organizationId, access.membershipId);
    return { ...access, eventScope };
  }

  private async loadAccess(
    tx: TenantPrismaClient,
    userId: string,
    workspace: WorkspaceFilter,
  ): Promise<TenantAccess> {
    // A workspace the caller cannot see and one that does not exist are answered
    // identically: a tenant route must not reveal another organisation's existence.
    const membership = await tx.organizationMember.findFirst({
      where: { userId, ...workspace },
      select: {
        id: true,
        organizationId: true,
        status: true,
        capabilities: { select: { capabilityKey: true } },
        role: {
          select: {
            key: true,
            permissions: { select: { permission: { select: { key: true } } } },
          },
        },
        organization: {
          select: {
            status: true,
            capabilities: { select: { capabilityKey: true } },
          },
        },
      },
    });

    if (!membership || membership.status !== MemberStatus.ACTIVE) {
      throw membershipRequired();
    }

    // A suspended organisation is treated exactly like an inaccessible one: every
    // tenant route fails closed on the next request, including still-valid access tokens.
    if (membership.organization.status !== OrganizationStatus.ACTIVE) {
      throw membershipRequired();
    }

    return toTenantAccess(membership.organizationId, membership);
  }
}

function isMembershipRequired(error: unknown): boolean {
  return error instanceof AppException && error.code === 'membership_required';
}

function membershipRequired(): AppException {
  return AppException.forbidden(
    'membership_required',
    'You do not have access to this workspace.',
  );
}
