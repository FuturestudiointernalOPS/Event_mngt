import { Injectable } from '@nestjs/common';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';

/** The events one check-in agent was added to. */
@Injectable()
export class EventScopeRepository {
  async eventsOfMember(tx: TenantPrismaClient, organizationId: string, memberId: string): Promise<Array<{ id: string; slug: string }>> {
    const rows = await tx.eventStaff.findMany({
      where: { organizationId, memberId },
      select: { event: { select: { id: true, slug: true } } },
    });
    return rows.map((row) => row.event);
  }
}
