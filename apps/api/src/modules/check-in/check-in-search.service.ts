import { Injectable } from '@nestjs/common';
import type { CheckInCandidate } from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import { searchTerms } from './check-in-search.rules';
import { CheckInSearchRepository } from './check-in-search.repository';
import { CheckInsRepository } from './check-ins.repository';

/** Manual look-up for the check-in role, so the door never depends on seeing every registration. */
@Injectable()
export class CheckInSearchService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly search: CheckInSearchRepository,
    private readonly checkIns: CheckInsRepository,
  ) {}

  find(eventId: string, query: string): Promise<CheckInCandidate[]> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      const event = await this.checkIns.findEventStatus(tx, tenant.organizationId, eventId);
      if (!event) {
        throw AppException.notFound('not_found', 'Event not found.');
      }

      const rows = await this.search.search(tx, tenant.organizationId, eventId, searchTerms(query));
      return rows.map((row) => ({
        registrationId: row.id,
        firstName: row.person.firstName,
        lastName: row.person.lastName,
        organizationName: row.person.organizationName,
        category: row.category?.name ?? null,
        checkedIn: row.checkIns.length > 0,
      }));
    });
  }
}
