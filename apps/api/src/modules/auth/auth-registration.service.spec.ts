import { describe, expect, it, vi } from 'vitest';
import { UserStatus } from '../../database/prisma-client';
import { AuthRegistrationService } from './auth-registration.service';

function setup(user: { id: string; email: string; status: UserStatus } | null) {
  const prisma = {
    user: { findUnique: vi.fn().mockResolvedValue(user) },
    verificationToken: { create: vi.fn().mockResolvedValue({}) },
  };
  const email = { send: vi.fn().mockResolvedValue(undefined) };
  const config = { get: () => 'http://web.test' };
  const service = new AuthRegistrationService(prisma as never, config as never, email);
  return { service, prisma, email };
}

const account = (status: UserStatus) => ({ id: 'u1', email: 'new@example.com', status });

describe('AuthRegistrationService.resendVerification', () => {
  it('sends a fresh link to an account still waiting for verification', async () => {
    const { service, prisma, email } = setup(account(UserStatus.PENDING_VERIFICATION));

    await service.resendVerification('new@example.com');

    expect(prisma.verificationToken.create).toHaveBeenCalledTimes(1);
    expect(email.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'new@example.com', text: expect.stringContaining('http://web.test/verifier-email?token=') }),
    );
  });

  it.each([
    ['unknown', null],
    ['already active', account(UserStatus.ACTIVE)],
    ['suspended', account(UserStatus.SUSPENDED)],
  ])('stays silent for an %s address', async (_label, user) => {
    const { service, prisma, email } = setup(user);

    await service.resendVerification('new@example.com');

    expect(prisma.verificationToken.create).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });
});
