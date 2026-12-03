import { Injectable } from '@nestjs/common';
import { SYSTEM_ROLES, type ListPlatformUsersQuery } from '@event-platform/shared';
import { PrismaService } from '../../database/prisma.service';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';
import { Prisma, type UserStatus } from '../../database/prisma-client';

const USER_SELECT = {
  id: true,
  email: true,
  displayName: true,
  status: true,
  isPlatformAdmin: true,
  emailVerifiedAt: true,
  mfaEnabledAt: true,
  createdAt: true,
  sessions: {
    where: { revokedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: { lastUsedAt: true, createdAt: true },
  },
} as const satisfies Prisma.UserSelect;

export type PlatformUserRow = Prisma.UserGetPayload<{ select: typeof USER_SELECT }>;

/**
 * Account administration. Users are identity rows (not tenant-owned), so reads and writes go
 * straight through the database client; only memberships, which are tenant-owned, need the
 * platform administrator scope and arrive as `tx`.
 */
@Injectable()
export class PlatformUsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListPlatformUsersQuery): Promise<[PlatformUserRow[], number]> {
    const where: Prisma.UserWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.kind) where.isPlatformAdmin = query.kind === 'admin';
    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        { displayName: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    return Promise.all([
      this.prisma.user.findMany({
        where,
        select: USER_SELECT,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
  }

  find(userId: string): Promise<PlatformUserRow | null> {
    return this.prisma.user.findUnique({ where: { id: userId }, select: USER_SELECT });
  }

  activeSessionCount(userId: string): Promise<number> {
    return this.prisma.userSession.count({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    });
  }

  countActiveAdmins(): Promise<number> {
    return this.prisma.user.count({ where: { isPlatformAdmin: true, status: 'ACTIVE' } });
  }

  setStatus(userId: string, status: UserStatus): Promise<unknown> {
    return this.prisma.user.update({ where: { id: userId }, data: { status } });
  }

  markVerified(userId: string): Promise<unknown> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date(), status: 'ACTIVE' },
    });
  }

  setAdmin(userId: string, isPlatformAdmin: boolean): Promise<unknown> {
    return this.prisma.user.update({ where: { id: userId }, data: { isPlatformAdmin } });
  }

  resetMfa(userId: string): Promise<unknown> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        mfaSecretEnc: null,
        mfaEnabledAt: null,
        mfaLastStep: null,
        mfaRecoveryHashes: [],
        mfaFailedAttempts: 0,
        mfaLockedUntil: null,
      },
    });
  }

  revokeSessions(userId: string): Promise<{ count: number }> {
    return this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Erase the identity but keep the row: audit trails, events and registrations still point
   * at it, so deleting the row would either fail or rewrite history. The address is freed.
   */
  anonymise(userId: string, passwordHash: string): Promise<unknown> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        email: `deleted-${userId}@deleted.invalid`,
        displayName: null,
        companyName: null,
        jobTitle: null,
        sector: null,
        phone: null,
        country: null,
        city: null,
        bio: null,
        websiteUrl: null,
        goal: null,
        passwordHash,
        status: 'SUSPENDED',
        isPlatformAdmin: false,
        mfaSecretEnc: null,
        mfaEnabledAt: null,
        mfaLastStep: null,
        mfaRecoveryHashes: [],
      },
    });
  }

  deleteVerificationTokens(userId: string): Promise<unknown> {
    return this.prisma.verificationToken.deleteMany({ where: { userId } });
  }

  memberships(tx: TenantPrismaClient, userId: string) {
    return tx.organizationMember.findMany({
      where: { userId },
      select: {
        organizationId: true,
        status: true,
        organization: { select: { name: true, slug: true } },
        role: { select: { key: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Organisations per account. Memberships are tenant-owned: counted outside the
   * administrator scope, row-level security hides them all and every account shows zero.
   */
  async membershipCounts(tx: TenantPrismaClient, userIds: string[]): Promise<Map<string, number>> {
    const rows = await tx.organizationMember.groupBy({
      by: ['userId'],
      where: { userId: { in: userIds } },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.userId, row._count._all]));
  }

  removeMembership(tx: TenantPrismaClient, userId: string, organizationId: string) {
    return tx.organizationMember.deleteMany({ where: { userId, organizationId } });
  }

  /** Links still open for an address, in one organisation or everywhere. */
  revokeInvitations(tx: TenantPrismaClient, email: string, organizationId?: string) {
    return tx.invitation.deleteMany({ where: { email, consumedAt: null, ...(organizationId ? { organizationId } : {}) } });
  }

  removeAllMemberships(tx: TenantPrismaClient, userId: string) {
    return tx.organizationMember.deleteMany({ where: { userId } });
  }

  /** Organisations where this account is the only active administrator. */
  async soleAdminOrganizations(tx: TenantPrismaClient, userId: string) {
    const mine = await tx.organizationMember.findMany({
      where: { userId, status: 'ACTIVE', role: { key: SYSTEM_ROLES.organisationAdmin } },
      select: { organizationId: true, organization: { select: { name: true } } },
    });
    const sole: string[] = [];
    for (const m of mine) {
      const others = await tx.organizationMember.count({
        where: {
          organizationId: m.organizationId,
          status: 'ACTIVE',
          userId: { not: userId },
          role: { key: SYSTEM_ROLES.organisationAdmin },
        },
      });
      if (others === 0) sole.push(m.organization.name);
    }
    return sole;
  }
}
