import { Injectable } from '@nestjs/common';
import type { OutcomeKind } from '../../database/prisma-client';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';

export interface OutcomeRow {
  id: string;
  kind: OutcomeKind;
  title: string;
  profileId: string | null;
  amountCents: number | null;
  currency: string | null;
  notes: string | null;
  occurredOn: Date | null;
  createdAt: Date;
  profile: { registration: { person: { firstName: string; lastName: string } } } | null;
}

export interface OutcomeData {
  kind?: OutcomeKind;
  title?: string;
  profileId?: string | null;
  amountCents?: number | null;
  currency?: string | null;
  notes?: string | null;
  occurredOn?: Date | null;
}

const SELECT = {
  id: true,
  kind: true,
  title: true,
  profileId: true,
  amountCents: true,
  currency: true,
  notes: true,
  occurredOn: true,
  createdAt: true,
  profile: {
    select: { registration: { select: { person: { select: { firstName: true, lastName: true } } } } },
  },
} as const;

/** Every query carries the organisation predicate (R7). */
@Injectable()
export class OutcomesRepository {
  eventExists(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<boolean> {
    return tx.event.count({ where: { id: eventId, organizationId } }).then((count) => count > 0);
  }

  profileInEvent(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    profileId: string,
  ): Promise<boolean> {
    return tx.participantProfile
      .count({ where: { id: profileId, organizationId, eventId } })
      .then((count) => count > 0);
  }

  list(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<OutcomeRow[]> {
    return tx.eventOutcome.findMany({
      where: { organizationId, eventId },
      orderBy: [{ occurredOn: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
      select: SELECT,
    });
  }

  summarise(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
  ): Promise<{ kind: OutcomeKind; count: number; amountCents: number }[]> {
    return tx.eventOutcome
      .groupBy({
        by: ['kind'],
        where: { organizationId, eventId },
        _count: { _all: true },
        _sum: { amountCents: true },
      })
      .then((rows) =>
        rows.map((row) => ({
          kind: row.kind,
          count: row._count._all,
          amountCents: row._sum.amountCents ?? 0,
        })),
      );
  }

  create(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    recordedByUserId: string | null,
    data: OutcomeData & { kind: OutcomeKind; title: string },
  ): Promise<OutcomeRow> {
    return tx.eventOutcome.create({
      data: { organizationId, eventId, recordedByUserId, ...data },
      select: SELECT,
    });
  }

  async update(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    outcomeId: string,
    data: OutcomeData,
  ): Promise<OutcomeRow | null> {
    const { count } = await tx.eventOutcome.updateMany({
      where: { id: outcomeId, organizationId, eventId },
      data,
    });
    if (count === 0) return null;
    return tx.eventOutcome.findFirst({
      where: { id: outcomeId, organizationId, eventId },
      select: SELECT,
    });
  }

  remove(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    outcomeId: string,
  ): Promise<number> {
    return tx.eventOutcome
      .deleteMany({ where: { id: outcomeId, organizationId, eventId } })
      .then((result) => result.count);
  }
}
