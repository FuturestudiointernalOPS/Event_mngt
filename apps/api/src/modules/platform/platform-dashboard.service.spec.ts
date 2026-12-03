import { describe, expect, it, vi } from 'vitest';
import type { TenantTransactionService } from '../../database/tenant-transaction.service';
import type { PlatformDashboardRepository } from './platform-dashboard.repository';
import { PlatformDashboardService } from './platform-dashboard.service';

describe('PlatformDashboardService events', () => {
  it('lists every event, one page at a time, inside the platform-support scope', async () => {
    const eventsPage = vi.fn().mockResolvedValue({
      total: 21,
      rows: [
        {
          id: 'e1',
          name: 'Village',
          status: 'DRAFT',
          startsAt: new Date('2026-12-04T09:00:00Z'),
          organization: { name: 'Techbot', slug: 'techbot' },
          _count: { registrations: 3 },
        },
      ],
    });
    const withPlatformSupport = vi.fn((_actor: string, work: (tx: unknown) => unknown) => work({}));
    const service = new PlatformDashboardService(
      { withPlatformSupport } as unknown as TenantTransactionService,
      { eventsPage } as unknown as PlatformDashboardRepository,
    );

    const result = await service.events({ page: 2, pageSize: 20 }, 'admin');

    expect(withPlatformSupport).toHaveBeenCalledWith('admin', expect.any(Function));
    expect(eventsPage).toHaveBeenCalledWith({}, { page: 2, pageSize: 20 });
    expect(result).toEqual({
      page: 2,
      pageSize: 20,
      total: 21,
      items: [
        {
          id: 'e1',
          name: 'Village',
          status: 'DRAFT',
          startsAt: '2026-12-04T09:00:00.000Z',
          organizationName: 'Techbot',
          organizationSlug: 'techbot',
          registrations: 3,
        },
      ],
    });
  });
});
