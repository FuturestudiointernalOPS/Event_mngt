import { describe, expect, it, vi } from 'vitest';
import { UserStatus } from '../../database/prisma-client';
import { InvitedAccountService } from './invited-account.service';

function setup(status: UserStatus | null) {
  const user = {
    findUnique: vi.fn().mockResolvedValue(status ? { status } : null),
    upsert: vi.fn().mockResolvedValue({ id: 'user-1' }),
  };
  return { service: new InvitedAccountService({ user } as never), user };
}

describe('an account opened from an invitation', () => {
  it.each([null, UserStatus.PENDING_VERIFICATION])('is confirmed at once (existing: %s)', async (status) => {
    const { service, user } = setup(status);
    await expect(service.activate('door@example.test', 'a-long-password')).resolves.toEqual({ userId: 'user-1' });
    const { create } = user.upsert.mock.calls[0]![0];
    expect(create.status).toBe(UserStatus.ACTIVE);
    expect(create.emailVerifiedAt).toBeInstanceOf(Date);
    expect(create.passwordHash).not.toContain('a-long-password');
  });

  it.each([UserStatus.ACTIVE, UserStatus.SUSPENDED])('never replaces the password of a %s account', async (status) => {
    const { service, user } = setup(status);
    await expect(service.activate('door@example.test', 'a-long-password')).rejects.toMatchObject({ code: 'account_exists' });
    expect(user.upsert).not.toHaveBeenCalled();
  });
});
