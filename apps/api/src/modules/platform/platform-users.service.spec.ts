import { describe, expect, it, vi } from 'vitest';
import { AUDIT_ACTIONS } from '../../common/audit/audit.actions';
import { PlatformUsersService } from './platform-users.service';
import type { PlatformUsersRepository } from './platform-users.repository';

function userRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'u-1',
    email: 'someone@example.test',
    displayName: 'Someone',
    status: 'ACTIVE' as const,
    isPlatformAdmin: false,
    emailVerifiedAt: new Date('2026-11-01T00:00:00Z'),
    mfaEnabledAt: null,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    sessions: [],
    ...overrides,
  };
}

function setup(user = userRow()) {
  const repository = {
    find: vi.fn().mockResolvedValue(user),
    list: vi.fn(),
    activeSessionCount: vi.fn().mockResolvedValue(0),
    countActiveAdmins: vi.fn().mockResolvedValue(2),
    setStatus: vi.fn(),
    markVerified: vi.fn(),
    setAdmin: vi.fn(),
    resetMfa: vi.fn(),
    revokeSessions: vi.fn().mockResolvedValue({ count: 2 }),
    anonymise: vi.fn(),
    deleteVerificationTokens: vi.fn(),
    memberships: vi.fn().mockResolvedValue([]),
    membershipCounts: vi.fn().mockResolvedValue(new Map()),
    removeMembership: vi.fn().mockResolvedValue({ count: 1 }),
    removeAllMemberships: vi.fn(),
    revokeInvitations: vi.fn(),
    soleAdminOrganizations: vi.fn().mockResolvedValue([]),
  };
  const tenantTransaction = {
    withPlatformAdmin: vi.fn(async (_id: string, cb: (tx: unknown) => unknown) => cb({})),
  };
  const registration = { requestPasswordReset: vi.fn() };
  const audit = { record: vi.fn() };
  const service = new PlatformUsersService(
    repository as unknown as PlatformUsersRepository,
    tenantTransaction as never,
    registration as never,
    audit as never,
  );
  return { service, repository, registration, audit };
}

describe('PlatformUsersService', () => {
  it('counts organisations inside the administrator scope, where memberships are visible', async () => {
    const { service, repository } = setup();
    repository.list.mockResolvedValue([[userRow(), userRow({ id: 'u-2' })], 2]);
    repository.membershipCounts.mockResolvedValue(new Map([['u-1', 2]]));

    const result = await service.list({ page: 1, pageSize: 20 }, 'admin-1');

    expect(repository.membershipCounts).toHaveBeenCalledWith({}, ['u-1', 'u-2']);
    expect(result.items.map((user) => user.organizationCount)).toEqual([2, 0]);
  });

  it('suspends an account, ends its sessions and audits it', async () => {
    const { service, repository, audit } = setup();
    await service.setStatus('u-1', { status: 'SUSPENDED', reason: 'abuse' }, 'admin-1');
    expect(repository.setStatus).toHaveBeenCalledWith('u-1', 'SUSPENDED');
    expect(repository.revokeSessions).toHaveBeenCalledWith('u-1');
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: AUDIT_ACTIONS.platformUserSuspended, actorUserId: 'admin-1', targetId: 'u-1' }),
    );
  });

  it('refuses to let an administrator suspend, demote or delete themselves', async () => {
    const { service } = setup(userRow({ id: 'admin-1', isPlatformAdmin: true }));
    await expect(service.setStatus('admin-1', { status: 'SUSPENDED' }, 'admin-1')).rejects.toMatchObject({ code: 'cannot_target_self' });
    await expect(service.setAdmin('admin-1', { isPlatformAdmin: false }, 'admin-1')).rejects.toMatchObject({ code: 'cannot_target_self' });
    await expect(service.remove('admin-1', { confirmEmail: 'someone@example.test' }, 'admin-1')).rejects.toMatchObject({ code: 'cannot_target_self' });
  });

  it('never removes the last active administrator', async () => {
    const { service, repository } = setup(userRow({ isPlatformAdmin: true }));
    repository.countActiveAdmins.mockResolvedValue(1);
    await expect(service.setAdmin('u-1', { isPlatformAdmin: false }, 'admin-2')).rejects.toMatchObject({ code: 'last_administrator' });
    await expect(service.setStatus('u-1', { status: 'SUSPENDED' }, 'admin-2')).rejects.toMatchObject({ code: 'last_administrator' });
    expect(repository.setAdmin).not.toHaveBeenCalled();
  });

  it('only promotes an active account, and ends its sessions so the claim refreshes', async () => {
    const pending = setup(userRow({ status: 'PENDING_VERIFICATION' }));
    await expect(pending.service.setAdmin('u-1', { isPlatformAdmin: true }, 'admin-1')).rejects.toMatchObject({ code: 'user_not_active' });

    const { service, repository, audit } = setup();
    await service.setAdmin('u-1', { isPlatformAdmin: true }, 'admin-1');
    expect(repository.setAdmin).toHaveBeenCalledWith('u-1', true);
    expect(repository.revokeSessions).toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: AUDIT_ACTIONS.platformUserAdminGranted }));
  });

  it('reactivates to pending when the e-mail was never verified', async () => {
    const { service, repository } = setup(userRow({ status: 'SUSPENDED', emailVerifiedAt: null }));
    await service.setStatus('u-1', { status: 'ACTIVE' }, 'admin-1');
    expect(repository.setStatus).toHaveBeenCalledWith('u-1', 'PENDING_VERIFICATION');
  });

  it('deletes only after the e-mail address is retyped', async () => {
    const { service, repository } = setup();
    await expect(service.remove('u-1', { confirmEmail: 'wrong@example.test' }, 'admin-1')).rejects.toMatchObject({ code: 'confirmation_mismatch' });
    expect(repository.anonymise).not.toHaveBeenCalled();

    await service.remove('u-1', { confirmEmail: 'SOMEONE@example.test' }, 'admin-1');
    expect(repository.removeAllMemberships).toHaveBeenCalled();
    // Regression: a deleted account could be recreated from a link it still held.
    expect(repository.revokeInvitations).toHaveBeenCalled();
    expect(repository.revokeSessions).toHaveBeenCalledWith('u-1');
    expect(repository.anonymise).toHaveBeenCalledWith('u-1', expect.any(String));
  });

  it('blocks deleting the sole administrator of an organisation unless forced', async () => {
    const { service, repository, audit } = setup();
    repository.soleAdminOrganizations.mockResolvedValue(['Elma Tech']);
    await expect(service.remove('u-1', { confirmEmail: 'someone@example.test' }, 'admin-1')).rejects.toMatchObject({ code: 'sole_administrator' });
    expect(repository.anonymise).not.toHaveBeenCalled();

    await service.remove('u-1', { confirmEmail: 'someone@example.test', force: true }, 'admin-1');
    expect(repository.anonymise).toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: AUDIT_ACTIONS.platformUserDeleted }));
  });

  it('removing a membership that does not exist is a 404, not a silent success', async () => {
    const { service, repository } = setup();
    repository.removeMembership.mockResolvedValue({ count: 0 });
    await expect(service.removeMembership('u-1', 'org-9', 'admin-1')).rejects.toMatchObject({ code: 'membership_not_found' });
  });

  it('sends a reset link through the normal reset flow and audits it', async () => {
    const { service, registration, audit } = setup();
    await service.sendPasswordReset('u-1', 'admin-1');
    expect(registration.requestPasswordReset).toHaveBeenCalledWith('someone@example.test');
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: AUDIT_ACTIONS.platformUserPasswordResetSent }));
  });
});
