import { Injectable } from '@nestjs/common';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';

export interface WallCounts {
  registrations: number;
  checkedIn: number;
  meetings: number;
  introductionsRequested: number;
  introductionsIntroduced: number;
  outcomes: number;
}

/** Counts only: no row of personal data is ever selected here. */
@Injectable()
export class WallRepository {
  async counts(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<WallCounts> {
    const where = { organizationId, eventId };
    const [registrations, checkedIn, meetings, requested, introduced, outcomes] = await Promise.all([
      tx.registration.count({ where: { ...where, status: 'APPROVED' } }),
      tx.checkIn.count({ where }),
      tx.meeting.count({ where: { ...where, status: { in: ['ACCEPTED', 'COMPLETED'] } } }),
      tx.introductionRequest.count({ where }),
      tx.introductionRequest.count({ where: { ...where, status: { in: ['INTRODUCED', 'CLOSED'] } } }),
      tx.eventOutcome.count({ where }),
    ]);
    return {
      registrations,
      checkedIn,
      meetings,
      introductionsRequested: requested,
      introductionsIntroduced: introduced,
      outcomes,
    };
  }
}
