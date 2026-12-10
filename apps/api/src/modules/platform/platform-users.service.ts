import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  DeletePlatformUserRequest,
  ListPlatformUsersQuery,
  PlatformUserDetail,
  PlatformUserSummary,
  SetPlatformAdminRequest,
  UpdatePlatformUserStatusRequest,
} from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { AUDIT_ACTIONS, type AuditAction } from '../../common/audit/audit.actions';
import { AuditService } from '../../common/audit/audit.service';
import type { PaginatedResult } from '../../common/types/authenticated-user';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import { AuthRegistrationService } from '../auth/auth-registration.service';
import { hashPassword } from '../auth/credentials';
import { toPlatformUserDetail, toPlatformUserSummary } from './platform-users.mapper';
import { PlatformUsersRepository } from './platform-users.repository';

/**
 * Account administration for platform administrators.
 *
 * Guard rails: an administrator never acts on their own account in a way that could lock
 * them out, and the platform can never be left without an active administrator. Every action
 * is appended to the audit trail with the acting administrator.
 */
@Injectable()
export class PlatformUsersService {
  constructor(
    private readonly repository: PlatformUsersRepository,
    private readonly tenantTransaction: TenantTransactionService,
    private readonly registration: AuthRegistrationService,
    private readonly audit: AuditService,
  ) {}

  async list(query: ListPlatformUsersQuery, actorUserId: string): Promise<PaginatedResult<PlatformUserSummary>> {
    const [rows, total] = await this.repository.list(query);
    const counts = await this.tenantTransaction.withPlatformAdmin(actorUserId, (tx) =>
      this.repository.membershipCounts(tx, rows.map((row) => row.id)),
    );
    const items = rows.map((row) => toPlatformUserSummary(row, counts.get(row.id) ?? 0));
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async detail(userId: string, actorUserId: string): Promise<PlatformUserDetail> {
    const row = await this.require(userId);
    const [memberships, sessions] = await Promise.all([
      this.tenantTransaction.withPlatformAdmin(actorUserId, (tx) => this.repository.memberships(tx, userId)),
      this.repository.activeSessionCount(userId),
    ]);
    return toPlatformUserDetail(row, memberships, sessions);
  }

  async setStatus(userId: string, input: UpdatePlatformUserStatusRequest, actorUserId: string): Promise<PlatformUserDetail> {
    const user = await this.require(userId);
    if (input.status === 'SUSPENDED') {
      this.notSelf(userId, actorUserId, 'You cannot suspend your own account.');
      await this.keepOneAdmin(user.isPlatformAdmin);
      await this.repository.setStatus(userId, 'SUSPENDED');
      await this.repository.revokeSessions(userId);
    } else {
      await this.repository.setStatus(userId, user.emailVerifiedAt ? 'ACTIVE' : 'PENDING_VERIFICATION');
    }
    await this.record(
      input.status === 'SUSPENDED' ? AUDIT_ACTIONS.platformUserSuspended : AUDIT_ACTIONS.platformUserReactivated,
      user.id,
      actorUserId,
      input.reason ? { reason: input.reason } : undefined,
    );
    return this.detail(userId, actorUserId);
  }

  async verifyEmail(userId: string, actorUserId: string): Promise<PlatformUserDetail> {
    await this.require(userId);
    await this.repository.markVerified(userId);
    await this.record(AUDIT_ACTIONS.platformUserEmailVerified, userId, actorUserId);
    return this.detail(userId, actorUserId);
  }

  async sendPasswordReset(userId: string, actorUserId: string): Promise<void> {
    const user = await this.require(userId);
    await this.registration.requestPasswordReset(user.email);
    await this.record(AUDIT_ACTIONS.platformUserPasswordResetSent, userId, actorUserId);
  }

  async revokeSessions(userId: string, actorUserId: string): Promise<PlatformUserDetail> {
    await this.require(userId);
    const { count } = await this.repository.revokeSessions(userId);
    await this.record(AUDIT_ACTIONS.platformUserSessionsRevoked, userId, actorUserId, { revoked: count });
    return this.detail(userId, actorUserId);
  }

  async resetMfa(userId: string, actorUserId: string): Promise<PlatformUserDetail> {
    await this.require(userId);
    await this.repository.resetMfa(userId);
    await this.repository.revokeSessions(userId);
    await this.record(AUDIT_ACTIONS.platformUserMfaReset, userId, actorUserId);
    return this.detail(userId, actorUserId);
  }

  async setAdmin(userId: string, input: SetPlatformAdminRequest, actorUserId: string): Promise<PlatformUserDetail> {
    const user = await this.require(userId);
    if (input.isPlatformAdmin === user.isPlatformAdmin) return this.detail(userId, actorUserId);
    if (input.isPlatformAdmin) {
      if (user.status !== 'ACTIVE') {
        throw AppException.unprocessable('user_not_active', 'Only an active, verified account can become an administrator.');
      }
    } else {
      this.notSelf(userId, actorUserId, 'You cannot remove your own administrator access.');
      await this.keepOneAdmin(true);
    }
    await this.repository.setAdmin(userId, input.isPlatformAdmin);
    // Access tokens carry the administrator claim: end sessions so the change is immediate.
    await this.repository.revokeSessions(userId);
    await this.record(
      input.isPlatformAdmin ? AUDIT_ACTIONS.platformUserAdminGranted : AUDIT_ACTIONS.platformUserAdminRevoked,
      userId,
      actorUserId,
    );
    return this.detail(userId, actorUserId);
  }

  async removeMembership(userId: string, organizationId: string, actorUserId: string): Promise<PlatformUserDetail> {
    const user = await this.require(userId);
    const result = await this.tenantTransaction.withPlatformAdmin(actorUserId, async (tx) => {
      const removed = await this.repository.removeMembership(tx, userId, organizationId);
      if (removed.count > 0) await this.repository.revokeInvitations(tx, user.email, organizationId);
      return removed;
    });
    if (result.count === 0) throw AppException.notFound('membership_not_found', 'That account is not a member of this organisation.');
    await this.record(AUDIT_ACTIONS.platformUserMembershipRemoved, userId, actorUserId, { organizationId });
    return this.detail(userId, actorUserId);
  }

  /**
   * Irreversible. The identity is erased (address freed, password scrambled, sessions and
   * memberships removed); the row stays so history keeps a valid reference.
   */
  async remove(userId: string, input: DeletePlatformUserRequest, actorUserId: string): Promise<void> {
    const user = await this.require(userId);
    this.notSelf(userId, actorUserId, 'You cannot delete your own account.');
    if (input.confirmEmail.toLowerCase() !== user.email.toLowerCase()) {
      throw AppException.unprocessable('confirmation_mismatch', 'The e-mail address you typed does not match this account.');
    }
    await this.keepOneAdmin(user.isPlatformAdmin);

    const blocking = await this.tenantTransaction.withPlatformAdmin(actorUserId, (tx) =>
      this.repository.soleAdminOrganizations(tx, userId),
    );
    if (blocking.length > 0 && !input.force) {
      throw AppException.conflict(
        'sole_administrator',
        `This account is the only administrator of: ${blocking.join(', ')}. Confirm to delete it anyway.`,
      );
    }

    await this.tenantTransaction.withPlatformAdmin(actorUserId, async (tx) => {
      await this.repository.revokeInvitations(tx, user.email);
      await this.repository.removeAllMemberships(tx, userId);
    });
    await this.repository.revokeSessions(userId);
    await this.repository.deleteVerificationTokens(userId);
    await this.repository.anonymise(userId, await hashPassword(randomBytes(32).toString('hex')));
    await this.record(AUDIT_ACTIONS.platformUserDeleted, userId, actorUserId, { hadOrphanedOrganizations: blocking.length });
  }

  private async require(userId: string) {
    const row = await this.repository.find(userId);
    if (!row) throw AppException.notFound('user_not_found', 'Account not found.');
    return row;
  }

  private notSelf(userId: string, actorUserId: string, message: string): void {
    if (userId === actorUserId) throw AppException.unprocessable('cannot_target_self', message);
  }

  /** Refuse an action that would remove the last active platform administrator. */
  private async keepOneAdmin(targetIsAdmin: boolean): Promise<void> {
    if (targetIsAdmin && (await this.repository.countActiveAdmins()) <= 1) {
      throw AppException.conflict('last_administrator', 'The platform needs at least one active administrator.');
    }
  }

  private record(action: AuditAction, targetId: string, actorUserId: string, metadata?: Record<string, unknown>) {
    return this.audit.record({ action, actorUserId, organizationId: null, targetType: 'user', targetId, ...(metadata ? { metadata } : {}) });
  }
}
