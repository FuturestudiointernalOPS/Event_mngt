import { Injectable } from '@nestjs/common';
import {
  TenantTransactionService,
  type TenantPrismaClient,
} from '../../database/tenant-transaction.service';
import type { BadgeLookup } from '@event-platform/shared';
import { hashBadgeToken, referenceFromTypedCode, tokenFromQrPayload } from './badge.tokens';
import { BadgesRepository, type BadgeVerification } from './badges.repository';

export type { BadgeVerification } from './badges.repository';

/**
 * Badge lookup for check-in (WP-15).
 *
 * Kept apart from issuance so the raw token is hashed in exactly one place and the
 * check-in module imports a focused service rather than the whole badge lifecycle.
 */
@Injectable()
export class BadgeVerificationService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly repository: BadgesRepository,
  ) {}

  /**
   * Resolve a scanned token inside one event. The raw value is hashed here and never
   * stored; a token from another event or organisation simply returns null.
   */
  verifyForEvent(input: {
    organizationId: string;
    eventId: string;
    token: string;
  }): Promise<BadgeVerification | null> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      if (tenant.organizationId !== input.organizationId) {
        return null;
      }

      return this.verifyForEventInTransaction(
        tx,
        input.organizationId,
        input.eventId,
        input.token,
      );
    });
  }

  /** Transactional half, so check-in keeps verification and attendance in one scope. */
  verifyForEventInTransaction(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    token: string,
  ): Promise<BadgeVerification | null> {
    const reference = referenceFromTypedCode(token);
    if (reference) {
      return this.repository.verifyForReference(tx, organizationId, eventId, reference);
    }

    return this.repository.verifyForEvent(
      tx,
      organizationId,
      eventId,
      // A scanner reads the whole QR payload; the stored hash is of the token alone.
      hashBadgeToken(tokenFromQrPayload(token) ?? token),
    );
  }

  /**
   * Staff check-in without a token.
   *
   * The badge token is never retrievable, so a member of staff working from the name
   * search resolves the badge through the registration instead of inventing one.
   */
  verifyRegistrationInTransaction(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    registrationId: string,
  ): Promise<BadgeVerification | null> {
    return this.repository.verifyForRegistration(
      tx,
      organizationId,
      eventId,
      registrationId,
    );
  }

  /** Whose badge is this, and for which event: for staff at the wrong door. */
  describe(badgeCode: string): Promise<BadgeLookup> {
    const token = tokenFromQrPayload(badgeCode) ?? badgeCode;
    const typed = referenceFromTypedCode(badgeCode);

    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      const row = await this.repository.findByCode(
        tx,
        tenant.organizationId,
        typed ? { reference: typed, eventIds: tenant.eventIds } : { tokenHash: hashBadgeToken(token) },
      );
      // A check-in agent is not told who holds the badge of an event they do not work at.
      if (!row || (tenant.eventIds && !tenant.eventIds.includes(row.event.id))) return { found: false, badge: null };

      const { person, category, reference, status } = row.registration;
      return {
        found: true,
        badge: {
          reference,
          badgeStatus: row.status,
          registrationStatus: status,
          displayName: `${person.firstName} ${person.lastName}`.trim(),
          category: category?.name ?? null,
          event: { ...row.event, startsAt: row.event.startsAt.toISOString() },
        },
      };
    });
  }
}
