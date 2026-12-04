import { Injectable } from '@nestjs/common';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';
import type { EventRow, EventStatusCountRow } from './reports.rules';
import type { PortfolioEventRow, RecentRegistrationRow } from './reports.portfolio.rules';

export interface EventLocationRow {
  id: string;
  parentEventId: string | null;
  name: string;
  slug: string;
}

/**
 * Aggregates across events (WP-18): the organisation portfolio and an edition family.
 *
 * Kept apart from the single-event repository so each file stays one responsibility.
 * Both always include the organisation predicate.
 */
@Injectable()
export class ReportsPortfolioRepository {
  findEventLocation(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
  ): Promise<EventLocationRow | null> {
    return tx.event.findFirst({
      where: { id: eventId, organizationId },
      select: { id: true, parentEventId: true, name: true, slug: true },
    });
  }

  eventsForOrganization(
    tx: TenantPrismaClient,
    organizationId: string,
  ): Promise<PortfolioEventRow[]> {
    return tx.event.findMany({
      where: { organizationId },
      orderBy: [{ startsAt: 'desc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        startsAt: true,
        endsAt: true,
        venueName: true,
        bannerUrl: true,
        parentEventId: true,
        modules: { where: { moduleKey: 'checkin', enabled: true }, select: { moduleKey: true } },
      },
    });
  }

  activeCategoryCapacities(
    tx: TenantPrismaClient,
    organizationId: string,
  ): Promise<{ eventId: string; capacity: number | null }[]> {
    return tx.participantCategory.findMany({
      where: { organizationId, isActive: true },
      select: { eventId: true, capacity: true },
    });
  }

  countIssuedBadges(tx: TenantPrismaClient, organizationId: string): Promise<number> {
    return tx.badge.count({ where: { organizationId, status: 'ISSUED' } });
  }

  countMeetings(tx: TenantPrismaClient, organizationId: string): Promise<number> {
    return tx.meeting.count({
      where: { organizationId, status: { in: ['ACCEPTED', 'COMPLETED'] } },
    });
  }

  recentRegistrations(
    tx: TenantPrismaClient,
    organizationId: string,
    take: number,
  ): Promise<RecentRegistrationRow[]> {
    return tx.registration.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take,
      select: {
        id: true,
        eventId: true,
        status: true,
        createdAt: true,
        event: { select: { name: true } },
        category: { select: { name: true } },
        person: { select: { firstName: true, lastName: true, organizationName: true } },
      },
    });
  }

  organizationStatusCounts(
    tx: TenantPrismaClient,
    organizationId: string,
  ): Promise<EventStatusCountRow[]> {
    return this.groupStatus(tx, { organizationId });
  }

  /**
   * The root plus its direct editions. The service resolves the root first so calling
   * the route with an edition id returns the same family as calling it with the parent.
   */
  editionFamily(
    tx: TenantPrismaClient,
    organizationId: string,
    rootId: string,
  ): Promise<EventRow[]> {
    return tx.event.findMany({
      where: {
        organizationId,
        OR: [{ id: rootId }, { parentEventId: rootId }],
      },
      orderBy: [{ startsAt: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        startsAt: true,
        parentEventId: true,
      },
    });
  }

  eventStatusCounts(
    tx: TenantPrismaClient,
    organizationId: string,
    eventIds: string[],
  ): Promise<EventStatusCountRow[]> {
    return this.groupStatus(tx, { organizationId, eventId: { in: eventIds } });
  }

  /** People recorded at the door, across every event in the organisation. */
  countCheckIns(tx: TenantPrismaClient, organizationId: string): Promise<number> {
    return tx.checkIn.count({ where: { organizationId } });
  }

  private groupStatus(
    tx: TenantPrismaClient,
    where: { organizationId: string; eventId?: string | { in: string[] } },
  ): Promise<EventStatusCountRow[]> {
    return tx.registration
      .groupBy({
        by: ['eventId', 'status'],
        where,
        _count: { _all: true },
      })
      .then((rows) =>
        rows.map((row) => ({
          eventId: row.eventId,
          status: row.status,
          count: row._count._all,
        })),
      );
  }
}
