import { describe, expect, it } from 'vitest';
import { countsByStatus, participantName, toAccess, toTotals } from './platform-dashboard.mapper';

describe('platform dashboard mapping', () => {
  it('turns grouped counts into a status record and sums them', () => {
    const totals = toTotals({
      orgs: [{ status: 'ACTIVE', _count: { _all: 3 } }, { status: 'SUSPENDED', _count: { _all: 1 } }],
      members: 9,
      events: [{ status: 'PUBLISHED', _count: { _all: 4 } }, { status: 'DRAFT', _count: { _all: 2 } }],
      registrations: [{ status: 'APPROVED', _count: { _all: 10 } }, { status: 'PENDING', _count: { _all: 5 } }],
      participants: 14,
      checkedIn: 6,
    } as never);

    expect(totals.organizations).toEqual({ total: 4, active: 3, suspended: 1 });
    expect(totals.events).toEqual({ total: 6, byStatus: { PUBLISHED: 4, DRAFT: 2 } });
    expect(totals.registrations.total).toBe(15);
    expect(totals.participants).toBe(14);
  });

  it('reads an empty platform as zeros, not as missing keys', () => {
    const totals = toTotals({ orgs: [], members: 0, events: [], registrations: [], participants: 0, checkedIn: 0 } as never);
    expect(totals.organizations).toEqual({ total: 0, active: 0, suspended: 0 });
    expect(countsByStatus([])).toEqual({});
  });

  it('never shows the placeholder left by an erasure', () => {
    expect(participantName('[erased]', '[erased]')).toBe('—');
    expect(participantName('Ada', 'Lovelace')).toBe('Ada Lovelace');
  });

  it('lists platform administrators and each organisation administrator', () => {
    const access = toAccess(
      [{ id: 'u1', email: 'root@x.test', displayName: null, status: 'ACTIVE' }] as never,
      [
        {
          id: 'o1',
          name: 'Acme',
          slug: 'acme',
          status: 'ACTIVE',
          _count: { members: 4 },
          members: [{ status: 'ACTIVE', user: { email: 'boss@acme.test', displayName: 'Boss' } }],
        },
      ] as never,
    );
    expect(access.platformAdmins).toHaveLength(1);
    expect(access.organizations[0]).toMatchObject({ slug: 'acme', memberCount: 4, admins: [{ email: 'boss@acme.test' }] });
  });
});
