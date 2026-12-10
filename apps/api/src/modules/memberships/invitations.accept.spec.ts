import { describe, expect, it, vi } from 'vitest';
import { InvitationsService } from './invitations.service';

function setup(existing: { id: string; role: { key: string } } | null) {
  const tx = {
    user: { findUnique: vi.fn().mockResolvedValue({ email: 'door@example.test' }) },
    organization: { findUnique: vi.fn().mockResolvedValue({ id: 'org-1', slug: 'org', name: 'Org' }) },
  };
  const run = (_: string, work: (client: unknown) => unknown) => work(tx);
  const repository = {
    findInvitationByToken: vi.fn().mockResolvedValue({
      id: 'i1', organizationId: 'org-1', roleId: 'role-scan', eventId: 'e2',
      email: 'door@example.test', consumedAt: null, expiresAt: new Date(Date.now() + 60_000),
    }),
    findMembershipForUser: vi.fn().mockResolvedValue(existing),
    consumeInvitation: vi.fn().mockResolvedValue(1),
    createMembership: vi.fn().mockResolvedValue({ id: 'new-member' }),
    assignToEvent: vi.fn(),
  };
  const service = new InvitationsService(
    { withUserScope: run, withOrganizationScope: run } as never,
    {} as never, repository as never, {} as never, {} as never, {} as never,
  );
  return { service, repository };
}

describe('accepting a check-in invitation', () => {
  it('creates the membership and puts the agent on the event', async () => {
    const { service, repository } = setup(null);
    await service.accept('token', 'user-9');
    expect(repository.assignToEvent.mock.calls[0]![1]).toEqual({ organizationId: 'org-1', eventId: 'e2', memberId: 'new-member' });
  });

  it('adds a second event to somebody who is already an agent', async () => {
    const { service, repository } = setup({ id: 'm1', role: { key: 'checkin_staff' } });
    await service.accept('token', 'user-9');
    expect(repository.createMembership).not.toHaveBeenCalled();
    expect(repository.assignToEvent.mock.calls[0]![1]).toMatchObject({ eventId: 'e2', memberId: 'm1' });
  });

  it('still refuses a member of another role', async () => {
    const { service } = setup({ id: 'm1', role: { key: 'organisation_admin' } });
    await expect(service.accept('token', 'user-9')).rejects.toMatchObject({ code: 'member_exists' });
  });
});
