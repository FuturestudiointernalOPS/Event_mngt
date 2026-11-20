import { Injectable } from '@nestjs/common';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';

export interface CandidateRow {
  id: string;
  person: { firstName: string; lastName: string; organizationName: string | null };
  category: { name: string } | null;
  checkIns: { id: string }[];
}

const LIMIT = 10;

/** Approved registrations of one event matching a door search. Predicates carry the tenant (R7). */
@Injectable()
export class CheckInSearchRepository {
  search(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    terms: string[],
  ): Promise<CandidateRow[]> {
    return tx.registration.findMany({
      where: {
        organizationId,
        eventId,
        status: 'APPROVED',
        AND: terms.map((term) => ({
          person: {
            OR: [
              { firstName: { contains: term, mode: 'insensitive' as const } },
              { lastName: { contains: term, mode: 'insensitive' as const } },
              { organizationName: { contains: term, mode: 'insensitive' as const } },
            ],
          },
        })),
      },
      orderBy: [{ person: { lastName: 'asc' } }, { person: { firstName: 'asc' } }],
      take: LIMIT,
      select: {
        id: true,
        person: { select: { firstName: true, lastName: true, organizationName: true } },
        category: { select: { name: true } },
        checkIns: { select: { id: true }, take: 1 },
      },
    });
  }
}
