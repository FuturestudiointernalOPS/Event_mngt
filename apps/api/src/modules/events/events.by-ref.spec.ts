import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '../../common/audit/audit.service';
import type { TenantTransactionService } from '../../database/tenant-transaction.service';
import type { EventsRepository } from './events.repository';
import { EventsService } from './events.service';

const ID = '50b6911c-2f87-461b-be15-66e02e0648c9';

function build() {
  const repository = {
    findById: vi.fn().mockResolvedValue(null),
    findBySlug: vi.fn().mockResolvedValue(null),
  };
  const tenantTransaction = {
    withTenant: (work: (tx: unknown, tenant: unknown) => unknown) => work({}, { organizationId: 'org-1' }),
  } as unknown as TenantTransactionService;
  const service = new EventsService(
    tenantTransaction,
    repository as unknown as EventsRepository,
    {} as AuditService,
  );
  return { repository, service };
}

describe('EventsService.getByRef', () => {
  it('looks a readable name up inside the workspace', async () => {
    const { repository, service } = build();
    await expect(service.getByRef('innovation')).rejects.toMatchObject({ status: 404 });
    expect(repository.findBySlug).toHaveBeenCalledWith({}, 'org-1', 'innovation');
    expect(repository.findById).not.toHaveBeenCalled();
  });

  it('still accepts an id', async () => {
    const { repository, service } = build();
    await expect(service.getByRef(ID)).rejects.toMatchObject({ status: 404 });
    expect(repository.findById).toHaveBeenCalledWith({}, 'org-1', ID);
  });
});
