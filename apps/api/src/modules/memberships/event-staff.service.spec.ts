import { describe, expect, it, vi } from 'vitest';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { EventStaffService } from './event-staff.service';

const TENANT = { organizationId: 'org-1', userId: 'user-1', capabilities: Object.values(CAPABILITY_KEYS) };
const EVENT = { id: 'e1', name: 'Forum', slug: 'forum', organization: { name: 'Org', slug: 'org' } };

function setup(member: { id: string; role: { key: string } } | null, user: { id: string } | null = member ? { id: 'u2' } : null) {
  const repository = {
    findEvent: vi.fn().mockResolvedValue(EVENT),
    findCheckInRole: vi.fn().mockResolvedValue({ id: 'role-scan', permissions: [{ permission: { key: 'checkin:operate' } }] }),
    findMemberByUser: vi.fn().mockResolvedValue(member),
    findAssignment: vi.fn().mockResolvedValue(null),
    findAssignmentOfMember: vi.fn().mockResolvedValue(null),
    findPendingFor: vi.fn().mockResolvedValue(null),
    assign: vi.fn().mockResolvedValue({ id: 'a1', member: { user: { email: 'door@example.test', displayName: 'Door' } } }),
    revokePending: vi.fn().mockResolvedValue(0),
  };
  const memberships = {
    findUserByEmail: vi.fn().mockResolvedValue(user),
    listOrganizationCapabilityKeys: vi.fn().mockResolvedValue(Object.values(CAPABILITY_KEYS)),
    createInvitation: vi.fn().mockResolvedValue({ id: 'i1', email: 'door@example.test', expiresAt: new Date('2027-01-01T00:00:00Z') }),
  };
  const email = { send: vi.fn() };
  const service = new EventStaffService(
    { withTenant: (work: (tx: unknown, tenant: unknown) => unknown) => work({}, TENANT) } as never,
    { getOrThrow: () => TENANT } as never,
    repository as never,
    memberships as never,
    { record: vi.fn() } as never,
    { get: () => 'http://web.test' } as never,
    email as never,
  );
  return { service, repository, memberships, email };
}

describe('EventStaffService', () => {
  it('invites a newcomer to this event with the check-in role and e-mails the link', async () => {
    const { service, memberships, email } = setup(null);

    await expect(service.add('e1', { email: 'door@example.test' })).resolves.toMatchObject({ kind: 'INVITED' });

    expect(memberships.createInvitation.mock.calls[0]![1]).toMatchObject({ eventId: 'e1', roleId: 'role-scan' });
    expect(email.send.mock.calls[0]![0].text).toMatch(/http:\/\/web\.test\/invitation\?token=\S+/);
  });

  it('adds an existing agent at once and links them to the scanner', async () => {
    const { service, memberships, email } = setup({ id: 'm1', role: { key: 'checkin_staff' } });

    await expect(service.add('e1', { email: 'door@example.test' })).resolves.toMatchObject({ kind: 'MEMBER' });

    expect(memberships.createInvitation).not.toHaveBeenCalled();
    expect(email.send.mock.calls[0]![0].text).toContain('http://web.test/organisation/org/evenements/forum/scanner');
  });

  it('never turns a manager into an agent', async () => {
    const { service, repository, email } = setup({ id: 'm1', role: { key: 'organisation_admin' } });

    await expect(service.add('e1', { email: 'boss@example.test' })).rejects.toMatchObject({ code: 'member_exists' });
    expect(repository.assign).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });

  it('reports an unknown entry when removing', async () => {
    const { service } = setup(null);
    await expect(service.remove('e1', 'nobody')).rejects.toMatchObject({ code: 'not_found' });
  });
});
