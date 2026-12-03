import { Injectable } from '@nestjs/common';
import { TenantTransactionService } from '../../database/tenant-transaction.service';

/** The events one check-in agent was added to. */
@Injectable()
export class EventScopeRepository {
  constructor(private readonly tenantTransaction: TenantTransactionService) {}

  eventsOfMember(organizationId: string, memberId: string): Promise<Array<{ id: string; slug: string }>> {
    return this.tenantTransaction.withOrganizationScope(organizationId, async (tx) => {
      const rows = await tx.eventStaff.findMany({
        where: { organizationId, memberId },
        select: { event: { select: { id: true, slug: true } } },
      });
      return rows.map((row) => row.event);
    });
  }
}
