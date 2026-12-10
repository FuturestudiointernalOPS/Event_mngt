import { describe, expect, it, vi } from 'vitest';
import type { TenantTransactionService } from '../../database/tenant-transaction.service';
import type { EventsService } from '../events/events.service';
import type { WallRepository } from './wall.repository';
import { WallService } from './wall.service';

const TARGET = { id: 'event-1', organizationId: 'org-1', slug: 'summit', name: 'Summit' };

function build(target: unknown, counts = {}) {
  const events = { findPublicTarget: vi.fn().mockResolvedValue(target) } as unknown as EventsService;
  const scope = vi.fn((_org: string, fn: (tx: unknown) => unknown) => fn({}));
  const tenant = { withOrganizationScope: scope } as unknown as TenantTransactionService;
  const countsFn = vi.fn().mockResolvedValue({
    registrations: 12,
    checkedIn: 7,
    meetings: 3,
    introductionsRequested: 5,
    introductionsIntroduced: 2,
    outcomes: 1,
    ...counts,
  });
  const repository = { counts: countsFn } as unknown as WallRepository;
  return { service: new WallService(events, tenant, repository), scope, countsFn };
}

describe('WallService', () => {
  it('returns only aggregated counts, scoped to the organisation of the public event', async () => {
    const { service, scope, countsFn } = build(TARGET);
    const wall = await service.forEvent('summit');

    expect(scope).toHaveBeenCalledWith('org-1', expect.any(Function));
    expect(countsFn).toHaveBeenCalledWith(expect.anything(), 'org-1', 'event-1');
    expect(wall).toMatchObject({
      event: { name: 'Summit', slug: 'summit' },
      registrations: 12,
      checkedIn: 7,
      meetings: 3,
      introductions: { requested: 5, introduced: 2 },
      outcomes: 1,
    });
    expect(Object.keys(wall).sort()).toEqual(
      ['checkedIn', 'event', 'generatedAt', 'introductions', 'meetings', 'outcomes', 'registrations'],
    );
  });

  it('refuses an event that is not public', async () => {
    const { service, scope } = build(null);
    await expect(service.forEvent('private-one')).rejects.toMatchObject({ code: 'not_found' });
    expect(scope).not.toHaveBeenCalled();
  });
});
