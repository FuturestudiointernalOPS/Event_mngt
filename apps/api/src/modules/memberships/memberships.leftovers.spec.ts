import { describe, expect, it, vi } from 'vitest';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { EventStaffRepository } from './event-staff.repository';
import { MembershipsService } from './memberships.service';

const TENANT = { organizationId: 'org-1', userId: 'user-1', capabilities: Object.values(CAPABILITY_KEYS) };
const AGENT = {
  id: 'm1', status: 'ACTIVE', joinedAt: null, capabilities: [],
  user: { id: 'u2', email: 'door@example.test', displayName: null },
  role: { id: 'r1', key: 'checkin_staff', name: 'Check-in Staff', permissions: [] },
};

function setup() {
  const repository = {
    findMember: vi.fn().mockResolvedValue(AGENT),
    findRole: vi.fn().mockResolvedValue({ id: 'r2', key: 'reporting_officer', name: 'Reporting', permissions: [] }),
    listOrganizationCapabilityKeys: vi.fn().mockResolvedValue([]),
    updateRole: vi.fn(),
    removeMember: vi.fn(),
  };
  const staff = { clearAssignments: vi.fn(), revokeInvitationsFor: vi.fn() };
  const service = new MembershipsService(
    { withTenant: (work: (tx: unknown, tenant: unknown) => unknown) => work({}, TENANT) } as never,
    { getOrThrow: () => TENANT } as never,
    repository as never,
    { record: vi.fn() } as never,
    staff as never,
  );
  return { service, staff };
}

describe('what a changed seat leaves behind', () => {
  it('takes a promoted agent off the door teams (regression: they stayed listed)', async () => {
    const { service, staff } = setup();
    await service.updateMember('m1', { roleId: 'r2' });
    expect(staff.clearAssignments).toHaveBeenCalledWith({}, 'org-1', 'm1');
  });

  it('revokes the open links of a removed person (regression: they could come back)', async () => {
    const { service, staff } = setup();
    await service.remove('m1');
    expect(staff.revokeInvitationsFor).toHaveBeenCalledWith({}, 'org-1', 'door@example.test');
  });

  it('sees a pending team invitation when adding a door agent (regression: two open links)', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    await new EventStaffRepository().findPendingFor({ invitation: { findFirst } } as never, 'org-1', 'e1', 'door@example.test');
    expect(findFirst.mock.calls[0]![0].where.OR).toEqual([{ eventId: 'e1' }, { eventId: null }]);
  });
});
