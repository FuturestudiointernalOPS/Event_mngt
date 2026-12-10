import { Injectable } from '@nestjs/common';
import type { EventVisitors, RecordVisitRequest, VisitPage } from '@event-platform/shared';
import type { Request } from 'express';
import { AppException } from '../../common/app-exception';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import { EventsService } from '../events/events.service';
import { RegistrantSessionService } from '../registrations/registrant-session.service';
import { VisitsRepository } from './visits.repository';

const ACTIVE_MS = 5 * 60 * 1000;

@Injectable()
export class VisitsService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly events: EventsService,
    private readonly registrants: RegistrantSessionService,
    private readonly visits: VisitsRepository,
  ) {}

  /** A visit to a public page: the organisation comes from the event, never the caller. */
  async record(eventSlug: string, input: RecordVisitRequest, request: Request): Promise<void> {
    const target = await this.events.findPublicTarget(eventSlug);
    if (!target) return;
    const registrationId = await this.registrants.registrationIdFor(request, target.id);
    await this.tenantTransaction.withOrganizationScope(target.organizationId, async (tx) => {
      // The cookie may outlive an erased registration: only link what still exists.
      const known = registrationId
        ? await tx.registration.findFirst({
            where: { id: registrationId, organizationId: target.organizationId, eventId: target.id },
            select: { id: true },
          })
        : null;
      await this.visits.record(tx, {
        organizationId: target.organizationId,
        eventId: target.id,
        visitorId: input.visitorId,
        page: input.page,
        registrationId: known?.id ?? null,
      });
    });
  }

  list(eventId: string, now = new Date()): Promise<EventVisitors> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      const event = await tx.event.findFirst({
        where: { id: eventId, organizationId: tenant.organizationId },
        select: { id: true },
      });
      if (!event) throw AppException.notFound('not_found', 'Event not found.');

      const since = new Date(now.getTime() - ACTIVE_MS);
      const { rows, total, activeNow } = await this.visits.summary(tx, tenant.organizationId, eventId, since);
      return {
        total,
        activeNow,
        visitors: rows.map((row) => {
          const person = row.registration?.person;
          return {
            id: row.id,
            name: person ? `${person.firstName} ${person.lastName}` : null,
            page: row.page as VisitPage,
            visits: row.visits,
            lastSeenAt: row.lastSeenAt.toISOString(),
          };
        }),
      };
    });
  }
}
