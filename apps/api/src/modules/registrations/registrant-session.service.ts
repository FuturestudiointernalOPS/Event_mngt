import { Injectable } from '@nestjs/common';
import type {
  RecognizedRegistration,
  RegistrationReceipt,
  SubmitRegistrationRequest,
} from '@event-platform/shared';
import type { Request, Response } from 'express';
import { RegistrationStatus } from '../../database/prisma-client';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import { BadgesService } from '../badges/badges.service';
import { EventsService } from '../events/events.service';
import { RegistrantCookies } from './registrant-cookies';
import { RegistrantTokens } from './registrant-tokens';

const FORGOTTEN: RegistrationStatus[] = [RegistrationStatus.CANCELLED, RegistrationStatus.REJECTED];

/**
 * Recognises a browser that already registered to an event, so opening the page again shows
 * its confirmation rather than an empty form. The database is asked every time: a cancelled
 * or erased registration is forgotten, and a replaced badge is no longer shown.
 */
@Injectable()
export class RegistrantSessionService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly events: EventsService,
    private readonly badges: BadgesService,
    private readonly tokens: RegistrantTokens,
    private readonly cookies: RegistrantCookies,
  ) {}

  async remember(
    response: Response,
    eventSlug: string,
    input: SubmitRegistrationRequest,
    receipt: RegistrationReceipt,
  ): Promise<void> {
    const target = await this.events.findPublicTarget(eventSlug);
    if (!target) return;
    const row = await this.tenantTransaction.withOrganizationScope(target.organizationId, (tx) =>
      tx.registration.findFirst({
        where: { organizationId: target.organizationId, eventId: target.id, reference: receipt.reference },
        select: { id: true },
      }),
    );
    if (!row) return;
    await this.cookies.write(response, eventSlug, {
      registrationId: row.id,
      eventId: target.id,
      firstName: input.firstName,
      lastName: input.lastName,
      categoryKey: input.categoryKey ?? null,
      badgeCode: receipt.badgeCode ?? null,
    });
  }

  async recognize(request: Request, response: Response, eventSlug: string): Promise<RecognizedRegistration> {
    const access = await this.tokens.read('access', this.cookies.read(request, 'access'));
    const claims = access ?? (await this.tokens.read('refresh', this.cookies.read(request, 'refresh')));
    if (!claims) return { registration: null };

    const target = await this.events.findPublicTarget(eventSlug);
    if (!target || target.id !== claims.eventId) return { registration: null };

    const found = await this.tenantTransaction.withOrganizationScope(target.organizationId, async (tx) => {
      const row = await tx.registration.findFirst({
        where: { id: claims.registrationId, organizationId: target.organizationId, eventId: target.id },
        select: { reference: true, status: true, submittedAt: true },
      });
      if (!row || FORGOTTEN.includes(row.status)) return null;
      const badge = claims.badgeCode
        ? await this.badges.isCurrentCode(tx, target.organizationId, claims.registrationId, claims.badgeCode)
        : false;
      return { row, badge };
    });

    if (!found) {
      this.cookies.clear(response, eventSlug);
      return { registration: null };
    }
    // The access token expired and the refresh token vouched for the browser: renew both.
    if (!access) await this.cookies.write(response, eventSlug, claims);

    const receipt: RegistrationReceipt = {
      reference: found.row.reference,
      status: found.row.status,
      submittedAt: found.row.submittedAt.toISOString(),
      duplicate: false,
      badgeIssued: found.badge,
      ...(found.badge && claims.badgeCode ? { badgeCode: claims.badgeCode } : {}),
      ...(target.format !== 'IN_PERSON' && target.meetingUrl ? { meetingUrl: target.meetingUrl } : {}),
    };
    const { firstName, lastName, categoryKey } = claims;
    return { registration: { receipt, firstName, lastName, categoryKey } };
  }

  /** The registration this browser made for the event, read from its cookies. */
  async registrationIdFor(request: Request, eventId: string): Promise<string | null> {
    const claims =
      (await this.tokens.read('access', this.cookies.read(request, 'access'))) ??
      (await this.tokens.read('refresh', this.cookies.read(request, 'refresh')));
    return claims && claims.eventId === eventId ? claims.registrationId : null;
  }

  forget(response: Response, eventSlug: string): void {
    this.cookies.clear(response, eventSlug);
  }
}
