import { Injectable } from '@nestjs/common';
import type { PublicCatalogQuery } from '@event-platform/shared';
import {
  EventStatus,
  EventVisibility,
  OrganizationStatus,
  type Prisma,
} from '../../database/prisma-client';
import { PrismaService } from '../../database/prisma.service';

const CATALOG_SELECT = {
  slug: true,
  name: true,
  format: true,
  timeZone: true,
  startsAt: true,
  endsAt: true,
  venueName: true,
  bannerUrl: true,
  organization: { select: { name: true } },
} satisfies Prisma.EventSelect;

export type PublicCatalogRow = Prisma.EventGetPayload<{ select: typeof CATALOG_SELECT }>;

/**
 * Only PUBLIC events are listed (UNLISTED stays reachable by its link alone), only while
 * they have not ended, and only for active organisations.
 */
export function buildCatalogWhere(query: PublicCatalogQuery, now: Date): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = {
    visibility: EventVisibility.PUBLIC,
    status: {
      notIn: [EventStatus.DRAFT, EventStatus.CANCELLED, EventStatus.ARCHIVED, EventStatus.COMPLETED],
    },
    endsAt: { gte: now },
    organization: { status: OrganizationStatus.ACTIVE },
  };

  if (query.format) {
    where.format = query.format;
  }
  if (query.search) {
    const contains = { contains: query.search, mode: 'insensitive' as const };
    where.OR = [{ name: contains }, { venueName: contains }];
  }

  return where;
}

/**
 * Cross-organisation by design and anonymous: it relies on the SELECT-only public policies
 * on events and organizations (prisma/policies/tenant-rls.sql).
 */
@Injectable()
export class PublicCatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(where: Prisma.EventWhereInput, skip: number, take: number): Promise<[PublicCatalogRow[], number]> {
    return Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: [{ startsAt: 'asc' }, { slug: 'asc' }],
        skip,
        take,
        select: CATALOG_SELECT,
      }),
      this.prisma.event.count({ where }),
    ]);
  }
}
