import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from './jwt-auth.guard';

function setup(session: unknown) {
  const jwt = { verifyAsync: vi.fn().mockResolvedValue({ typ: 'access', sub: 'u1', sid: 's1', email: 'a@b.test', pad: true }) };
  const prisma = { userSession: { findUnique: vi.fn().mockResolvedValue(session) } };
  const config = { get: vi.fn().mockReturnValue('secret') };
  const reflector = { getAllAndOverride: vi.fn().mockReturnValue(false) };
  const guard = new JwtAuthGuard(reflector as never, jwt as never, config as never, prisma as never);
  const request = { headers: { authorization: 'Bearer t' } } as Record<string, unknown>;
  const context = { getHandler: () => null, getClass: () => null, switchToHttp: () => ({ getRequest: () => request }) };
  return { guard, request, context: context as never };
}

const future = new Date(Date.now() + 60_000);
const live = { revokedAt: null, expiresAt: future, user: { status: 'ACTIVE', isPlatformAdmin: true } };

describe('JwtAuthGuard session checks (regression: revoked access kept working until token expiry)', () => {
  it('accepts a live session and reads the administrator flag from the database', async () => {
    const { guard, request, context } = setup({ ...live, user: { status: 'ACTIVE', isPlatformAdmin: false } });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    // The token still says pad:true, but the account was demoted since.
    expect((request.user as { isPlatformAdmin: boolean }).isPlatformAdmin).toBe(false);
  });

  it.each([
    ['a revoked session', { ...live, revokedAt: new Date() }],
    ['an expired session', { ...live, expiresAt: new Date(Date.now() - 1000) }],
    ['a suspended account', { ...live, user: { status: 'SUSPENDED', isPlatformAdmin: true } }],
    ['an unknown session', null],
  ])('rejects %s', async (_label, session) => {
    const { guard, context } = setup(session);
    await expect(guard.canActivate(context)).rejects.toMatchObject({ code: 'token_expired' });
  });
});
