import { Injectable } from '@nestjs/common';
import type { EventWall } from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import { EventsService } from '../events/events.service';
import { WallRepository } from './wall.repository';

/**
 * Public data wall. The event is resolved from its public slug (published and visible only),
 * and the organisation id comes from that row, never from the request.
 */
@Injectable()
export class WallService {
  constructor(
    private readonly events: EventsService,
    private readonly tenantTransaction: TenantTransactionService,
    private readonly repository: WallRepository,
  ) {}

  async forEvent(eventSlug: string): Promise<EventWall> {
    const target = await this.events.findPublicTarget(eventSlug);
    if (!target) {
      throw AppException.notFound('not_found', 'Event not found.');
    }

    const counts = await this.tenantTransaction.withOrganizationScope(
      target.organizationId,
      (tx) => this.repository.counts(tx, target.organizationId, target.id),
    );

    return {
      event: { name: target.name, slug: target.slug },
      generatedAt: new Date().toISOString(),
      registrations: counts.registrations,
      checkedIn: counts.checkedIn,
      meetings: counts.meetings,
      introductions: {
        requested: counts.introductionsRequested,
        introduced: counts.introductionsIntroduced,
      },
      outcomes: counts.outcomes,
    };
  }
}
