import { describe, expect, it, vi } from 'vitest';
import type {
  TenantPrismaClient,
  TenantTransactionService,
} from '../../database/tenant-transaction.service';
import type { CheckInSearchRepository } from './check-in-search.repository';
import { CheckInSearchService } from './check-in-search.service';
import type { CheckInsRepository } from './check-ins.repository';

const TX = {} as TenantPrismaClient;
const TENANT = { organizationId: 'org-1', userId: 'u-1', membershipId: 'm-1', permissions: [] };

function build(event: unknown, rows: unknown[] = []) {
  const tenant = {
    withTenant: <T>(fn: (tx: TenantPrismaClient, t: typeof TENANT) => Promise<T>) => fn(TX, TENANT),
  } as unknown as TenantTransactionService;
  const search = { search: vi.fn().mockResolvedValue(rows) };
  const checkIns = { findEventStatus: vi.fn().mockResolvedValue(event) };
  return {
    service: new CheckInSearchService(tenant, search as unknown as CheckInSearchRepository, checkIns as unknown as CheckInsRepository),
    search,
  };
}

describe('CheckInSearchService', () => {
  it('returns a minimal candidate view without contact data', async () => {
    const { service, search } = build({ id: 'e-1', status: 'PUBLISHED' }, [
      {
        id: 'r-1',
        person: { firstName: 'Ada', lastName: 'Lovelace', organizationName: 'Analytical', email: 'ada@x.test' },
        category: { name: 'VIP' },
        checkIns: [{ id: 'c-1' }],
      },
    ]);
    const result = await service.find('e-1', 'ada love');

    expect(search.search).toHaveBeenCalledWith(TX, 'org-1', 'e-1', ['ada', 'love']);
    expect(result).toEqual([
      { registrationId: 'r-1', firstName: 'Ada', lastName: 'Lovelace', organizationName: 'Analytical', category: 'VIP', checkedIn: true },
    ]);
    expect(JSON.stringify(result)).not.toContain('@');
  });

  it('answers not found for an event outside the tenant', async () => {
    const { service, search } = build(null);
    await expect(service.find('other', 'ada')).rejects.toMatchObject({ code: 'not_found' });
    expect(search.search).not.toHaveBeenCalled();
  });
});
