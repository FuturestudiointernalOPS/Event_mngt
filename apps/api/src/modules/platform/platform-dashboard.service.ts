import { Injectable } from '@nestjs/common';
import type {
  PlatformAccess,
  PlatformAuditEntry,
  PlatformAuditQuery,
  PlatformDashboard,
  PlatformEvent,
  PlatformEventsQuery,
} from '@event-platform/shared';
import type { PaginatedResult } from '../../common/types/authenticated-user';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import {
  toAccess,
  toAuditEntries,
  toEvents,
  toRecentRegistrations,
  toTopOrganizations,
  toTotals,
} from './platform-dashboard.mapper';
import { PlatformDashboardRepository } from './platform-dashboard.repository';

const ACTIVITY_ITEMS = 10;

/** The platform console's read models, built inside the read-only platform-support scope. */
@Injectable()
export class PlatformDashboardService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly repository: PlatformDashboardRepository,
  ) {}

  dashboard(actorUserId: string): Promise<PlatformDashboard> {
    return this.tenantTransaction.withPlatformSupport(actorUserId, async (tx) => {
      const [totals, live, registrations, top, activity] = await Promise.all([
        this.repository.totals(tx),
        this.repository.liveEvents(tx, new Date()),
        this.repository.recentRegistrations(tx),
        this.repository.topOrganizations(tx),
        this.repository.recentActivity(tx, ACTIVITY_ITEMS),
      ]);

      return {
        generatedAt: new Date().toISOString(),
        totals: toTotals(totals),
        liveEvents: toEvents(live),
        recentRegistrations: toRecentRegistrations(registrations),
        topOrganizations: toTopOrganizations(top),
        recentActivity: toAuditEntries(activity).map((entry) => ({
          id: entry.id,
          createdAt: entry.createdAt,
          action: entry.action,
          organizationName: entry.organizationName,
          organizationSlug: entry.organizationSlug,
          actorEmail: entry.actorEmail,
        })),
      };
    });
  }

  events(query: PlatformEventsQuery, actorUserId: string): Promise<PaginatedResult<PlatformEvent>> {
    return this.tenantTransaction.withPlatformSupport(actorUserId, async (tx) => {
      const { rows, total } = await this.repository.eventsPage(tx, query);
      return { items: toEvents(rows), page: query.page, pageSize: query.pageSize, total };
    });
  }

  audit(query: PlatformAuditQuery, actorUserId: string): Promise<PaginatedResult<PlatformAuditEntry>> {
    return this.tenantTransaction.withPlatformSupport(actorUserId, async (tx) => {
      const { rows, total } = await this.repository.auditPage(tx, query);
      return { items: toAuditEntries(rows), page: query.page, pageSize: query.pageSize, total };
    });
  }

  async access(actorUserId: string): Promise<PlatformAccess> {
    // Read before opening the scope: a query outside the transaction while one is open
    // takes a second connection, and deadlocks where there is only one.
    const admins = await this.repository.platformAdmins();
    const organizations = await this.tenantTransaction.withPlatformSupport(actorUserId, (tx) =>
      this.repository.organizationAdmins(tx),
    );
    return toAccess(admins, organizations);
  }
}
