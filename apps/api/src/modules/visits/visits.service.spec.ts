import { describe, expect, it, vi } from 'vitest';
import type { TenantTransactionService } from '../../database/tenant-transaction.service';
import type { EventsService } from '../events/events.service';
import type { RegistrantSessionService } from '../registrations/registrant-session.service';
import type { VisitsRepository } from './visits.repository';
import { VisitsService } from './visits.service';

const TARGET = { id: 'e1', organizationId: 'org-1' };
const INPUT = { visitorId: '50b6911c-2f87-461b-be15-66e02e0648c9', page: 'event' as const };

function build(options: { target?: typeof TARGET | null; registrationId?: string | null; exists?: boolean } = {}) {
  const tx = {
    registration: { findFirst: vi.fn().mockResolvedValue(options.exists === false ? null : { id: 'r1' }) },
    event: { findFirst: vi.fn().mockResolvedValue({ id: 'e1' }) },
  };
  const repository = {
    record: vi.fn(),
    summary: vi.fn().mockResolvedValue({
      total: 2,
      activeNow: 1,
      rows: [
        { id: 'v1', page: 'registration', visits: 3, lastSeenAt: new Date('2026-12-10T10:00:00Z'), registration: { person: { firstName: 'Ada', lastName: 'Obi' } } },
        { id: 'v2', page: 'event', visits: 1, lastSeenAt: new Date('2026-12-10T09:00:00Z'), registration: null },
      ],
    }),
  };
  const transaction = {
    withOrganizationScope: (_id: string, work: (client: unknown) => unknown) => work(tx),
    withTenant: (work: (client: unknown, tenant: unknown) => unknown) => work(tx, { organizationId: 'org-1' }),
  };
  const service = new VisitsService(
    transaction as unknown as TenantTransactionService,
    { findPublicTarget: vi.fn().mockResolvedValue(options.target === undefined ? TARGET : options.target) } as unknown as EventsService,
    { registrationIdFor: vi.fn().mockResolvedValue(options.registrationId ?? null) } as unknown as RegistrantSessionService,
    repository as unknown as VisitsRepository,
  );
  return { service, repository };
}

describe('VisitsService', () => {
  it('names a visitor only when that browser registered', async () => {
    const { service, repository } = build({ registrationId: 'r1' });
    await service.record('summit', INPUT, {} as never);
    expect(repository.record).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ organizationId: 'org-1', eventId: 'e1', registrationId: 'r1' }));
  });

  it('keeps a visitor anonymous otherwise, including after their registration was erased', async () => {
    const { service, repository } = build({ registrationId: 'r1', exists: false });
    await service.record('summit', INPUT, {} as never);
    expect(repository.record).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ registrationId: null }));
  });

  it('records nothing for an event that is not public', async () => {
    const { service, repository } = build({ target: null });
    await service.record('draft', INPUT, {} as never);
    expect(repository.record).not.toHaveBeenCalled();
  });

  it('lists visitors with their name when known', async () => {
    const { service } = build();
    const result = await service.list('e1');
    expect(result.total).toBe(2);
    expect(result.visitors.map((visitor) => visitor.name)).toEqual(['Ada Obi', null]);
  });
});
