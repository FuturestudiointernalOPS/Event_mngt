import { describe, expect, it, vi } from 'vitest';
import type {
  TenantPrismaClient,
  TenantTransactionService,
} from '../../database/tenant-transaction.service';
import type { OutcomeRow, OutcomesRepository } from './outcomes.repository';
import { OutcomesService } from './outcomes.service';

const TX = {} as TenantPrismaClient;
const TENANT = { organizationId: 'org-1', userId: 'user-1', membershipId: 'm-1', permissions: [] };

function row(overrides: Partial<OutcomeRow> = {}): OutcomeRow {
  return {
    id: 'o-1',
    kind: 'FUNDING',
    title: 'Seed round',
    profileId: null,
    amountCents: 5_000_000,
    currency: 'EUR',
    notes: null,
    occurredOn: new Date('2027-02-01T00:00:00.000Z'),
    createdAt: new Date('2027-02-02T10:00:00.000Z'),
    profile: null,
    ...overrides,
  };
}

function build(repo: Partial<Record<keyof OutcomesRepository, unknown>>): OutcomesService {
  const tenant = {
    withTenant: <T>(fn: (tx: TenantPrismaClient, t: typeof TENANT) => Promise<T>) => fn(TX, TENANT),
  } as unknown as TenantTransactionService;
  const repository = {
    eventExists: vi.fn().mockResolvedValue(true),
    profileInEvent: vi.fn().mockResolvedValue(true),
    ...repo,
  } as unknown as OutcomesRepository;
  return new OutcomesService(tenant, repository);
}

describe('OutcomesService', () => {
  it('lists outcomes with a summary line for every kind, even when empty', async () => {
    const service = build({
      list: vi.fn().mockResolvedValue([row()]),
      summarise: vi.fn().mockResolvedValue([{ kind: 'FUNDING', count: 1, amountCents: 5_000_000 }]),
    });
    const result = await service.list('event-1');
    expect(result.items).toHaveLength(1);
    expect(result.summary.map((s) => s.kind)).toEqual([
      'FUNDING',
      'PILOT',
      'PARTNERSHIP',
      'MENTORSHIP',
      'OTHER',
    ]);
    expect(result.summary[0]).toMatchObject({ count: 1, amountCents: 5_000_000 });
    expect(result.summary[1]).toMatchObject({ count: 0, amountCents: 0 });
  });

  it('refuses an unknown event', async () => {
    const service = build({ eventExists: vi.fn().mockResolvedValue(false) });
    await expect(service.list('missing')).rejects.toMatchObject({ code: 'not_found' });
  });

  it('refuses a profile from another event or tenant', async () => {
    const create = vi.fn();
    const service = build({ profileInEvent: vi.fn().mockResolvedValue(false), create });
    await expect(
      service.create('event-1', { kind: 'PILOT', title: 'Pilot with a hospital', profileId: 'foreign' }),
    ).rejects.toMatchObject({ code: 'invalid_reference' });
    expect(create).not.toHaveBeenCalled();
  });

  it('records the acting staff member and converts the date', async () => {
    const create = vi.fn().mockResolvedValue(row());
    const service = build({ create });
    await service.create('event-1', {
      kind: 'FUNDING',
      title: 'Seed round',
      amountCents: 5_000_000,
      currency: 'EUR',
      occurredOn: '2027-02-01',
    });
    expect(create).toHaveBeenCalledWith(
      TX,
      'org-1',
      'event-1',
      'user-1',
      expect.objectContaining({ occurredOn: new Date('2027-02-01T00:00:00.000Z') }),
    );
  });

  it('answers not found when updating or deleting a row of another tenant', async () => {
    const service = build({
      update: vi.fn().mockResolvedValue(null),
      remove: vi.fn().mockResolvedValue(0),
    });
    await expect(service.update('event-1', 'o-1', { title: 'Renamed' })).rejects.toMatchObject({ code: 'not_found' });
    await expect(service.remove('event-1', 'o-1')).rejects.toMatchObject({ code: 'not_found' });
  });
});
