import { Injectable } from '@nestjs/common';
import type { VisitPage } from '@event-platform/shared';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';

export interface VisitWrite {
  organizationId: string;
  eventId: string;
  visitorId: string;
  page: VisitPage;
  registrationId: string | null;
}

/** Visits older than this are of no use to an organiser and are not kept. */
const KEPT_MS = 30 * 24 * 60 * 60 * 1000;
const LISTED = 100;

@Injectable()
export class VisitsRepository {
  /** One row per browser and event, however many times it comes back. */
  async record(tx: TenantPrismaClient, visit: VisitWrite, now = new Date()): Promise<void> {
    const { organizationId, eventId, visitorId, page, registrationId } = visit;
    await tx.eventVisit.upsert({
      where: { eventId_visitorId: { eventId, visitorId } },
      create: { organizationId, eventId, visitorId, page, registrationId, lastSeenAt: now, firstSeenAt: now },
      update: {
        page,
        lastSeenAt: now,
        visits: { increment: 1 },
        ...(registrationId ? { registrationId } : {}),
      },
    });
    await tx.eventVisit.deleteMany({
      where: { organizationId, eventId, lastSeenAt: { lt: new Date(now.getTime() - KEPT_MS) } },
    });
  }

  async summary(tx: TenantPrismaClient, organizationId: string, eventId: string, activeSince: Date) {
    const where = { organizationId, eventId };
    const rows = await tx.eventVisit.findMany({
      where,
      orderBy: { lastSeenAt: 'desc' },
      take: LISTED,
      select: {
        id: true,
        page: true,
        visits: true,
        lastSeenAt: true,
        registration: { select: { person: { select: { firstName: true, lastName: true } } } },
      },
    });
    const total = await tx.eventVisit.count({ where });
    const activeNow = await tx.eventVisit.count({ where: { ...where, lastSeenAt: { gte: activeSince } } });
    return { rows, total, activeNow };
  }
}
