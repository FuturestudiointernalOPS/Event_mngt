import { Injectable } from '@nestjs/common';
import { SYSTEM_ROLES } from '@event-platform/shared';
import type { ActivateStaffResponse, InvitationPreview } from '@event-platform/shared';
import { hashOpaqueToken } from '../../common/utils/tokens';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import { InvitedAccountService } from '../auth/invited-account.service';
import { InvitationsService } from './invitations.service';
import { MembershipsRepository } from './memberships.repository';
import { assertInvitationUsable, invalidInvitation } from './memberships.rules';
import { StaffActivationRepository } from './staff-activation.repository';

/**
 * The check-in agent's way in: open the link, choose a password, scan. No account form,
 * verification e-mail or organisation questions.
 */
@Injectable()
export class StaffActivationService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly memberships: MembershipsRepository,
    private readonly repository: StaffActivationRepository,
    private readonly accounts: InvitedAccountService,
    private readonly invitations: InvitationsService,
  ) {}

  async preview(token: string): Promise<InvitationPreview> {
    const { email, place } = await this.locate(token);
    const activation = !isDoorInvitation(place)
      ? 'STANDARD'
      : (await this.accounts.needsPassword(email)) ? 'SET_PASSWORD' : 'SIGN_IN';

    return {
      email,
      organizationName: place.organizationName,
      eventName: place.event?.name ?? null,
      activation,
    };
  }

  /** The invitation is checked before any account is touched, then accepted as usual. */
  async activate(token: string, password: string): Promise<ActivateStaffResponse> {
    const { email, place } = await this.locate(token);

    if (!isDoorInvitation(place)) {
      throw invalidInvitation();
    }

    const { userId } = await this.accounts.activate(email, password);
    await this.invitations.accept(token, userId);

    return { email, organizationSlug: place.organizationSlug, eventSlug: place.event.slug };
  }

  private async locate(token: string) {
    const tokenHash = hashOpaqueToken(token);
    const invitation = await this.tenantTransaction.withInvitationScope(tokenHash, (tx) =>
      this.memberships.findInvitationByToken(tx, tokenHash),
    );

    if (!invitation) {
      throw invalidInvitation();
    }

    // The link is the credential here, so the address is the invitation's own.
    assertInvitationUsable(invitation, invitation.email);

    const place = await this.tenantTransaction.withOrganizationScope(invitation.organizationId, (tx) =>
      this.repository.describe(tx, invitation),
    );

    if (!place) {
      throw invalidInvitation();
    }

    return { email: invitation.email, place };
  }
}

type Place = NonNullable<Awaited<ReturnType<StaffActivationRepository['describe']>>>;

const isDoorInvitation = (place: Place): place is Place & { event: NonNullable<Place['event']> } =>
  place.roleKey === SYSTEM_ROLES.checkInStaff && place.event !== null;
