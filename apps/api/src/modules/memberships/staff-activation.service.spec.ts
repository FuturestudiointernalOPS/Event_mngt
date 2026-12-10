import { describe, expect, it, vi } from 'vitest';
import { StaffActivationService } from './staff-activation.service';

const invitation = {
  id: 'i1', organizationId: 'org-1', roleId: 'r1', eventId: 'e1',
  email: 'door@example.test', consumedAt: null as Date | null, expiresAt: new Date(Date.now() + 60_000),
};
const door = { roleKey: 'checkin_staff', organizationName: 'Org', organizationSlug: 'org', event: { name: 'Fair', slug: 'fair' } };

function setup(options: { found?: Partial<typeof invitation> | null; place?: object; needsPassword?: boolean } = {}) {
  const run = (_: string, work: (client: unknown) => unknown) => work({});
  const found = options.found === null ? null : { ...invitation, ...options.found };
  const accounts = {
    needsPassword: vi.fn().mockResolvedValue(options.needsPassword ?? true),
    activate: vi.fn().mockResolvedValue({ userId: 'user-1' }),
  };
  const invitations = { accept: vi.fn() };
  const service = new StaffActivationService(
    { withInvitationScope: run, withOrganizationScope: run } as never,
    { findInvitationByToken: vi.fn().mockResolvedValue(found) } as never,
    { describe: vi.fn().mockResolvedValue({ ...door, ...options.place }) } as never,
    accounts as never,
    invitations as never,
  );
  return { service, accounts, invitations };
}

describe('activating a check-in invitation', () => {
  it('asks a new agent for a password only', async () => {
    await expect(setup().service.preview('token')).resolves.toEqual({
      email: 'door@example.test', organizationName: 'Org', eventName: 'Fair', activation: 'SET_PASSWORD',
    });
  });

  it('asks somebody with an account to sign in', async () => {
    await expect(setup({ needsPassword: false }).service.preview('token')).resolves.toMatchObject({ activation: 'SIGN_IN' });
  });

  it('creates the account, accepts the invitation and says where to go', async () => {
    const { service, accounts, invitations } = setup();
    await expect(service.activate('token', 'a-long-password')).resolves.toEqual({
      email: 'door@example.test', organizationSlug: 'org', eventSlug: 'fair',
    });
    expect(accounts.activate).toHaveBeenCalledWith('door@example.test', 'a-long-password');
    expect(invitations.accept).toHaveBeenCalledWith('token', 'user-1');
  });

  it('keeps the usual sign-up for other roles', async () => {
    const { service, accounts } = setup({ place: { roleKey: 'organisation_admin', event: null } });
    await expect(service.preview('token')).resolves.toMatchObject({ activation: 'STANDARD' });
    await expect(service.activate('token', 'a-long-password')).rejects.toMatchObject({ code: 'invalid_invitation' });
    expect(accounts.activate).not.toHaveBeenCalled();
  });

  it.each([
    ['unknown', null],
    ['used', { consumedAt: new Date() }],
    ['expired', { expiresAt: new Date(Date.now() - 1) }],
  ])('touches no account for an %s link', async (_, found) => {
    const { service, accounts } = setup({ found });
    await expect(service.activate('token', 'a-long-password')).rejects.toMatchObject({ code: 'invalid_invitation' });
    expect(accounts.activate).not.toHaveBeenCalled();
  });
});
