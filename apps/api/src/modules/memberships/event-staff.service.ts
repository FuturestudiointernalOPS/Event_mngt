import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SYSTEM_ROLES, type AddEventStaffRequest, type EventStaffEntry } from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { AUDIT_ACTIONS } from '../../common/audit/audit.actions';
import { AuditService } from '../../common/audit/audit.service';
import { generateOpaqueToken, hashOpaqueToken } from '../../common/utils/tokens';
import type { Env } from '../../config/env.validation';
import { TenantContextService } from '../../database/tenant-context.service';
import { TenantTransactionService, type TenantPrismaClient } from '../../database/tenant-transaction.service';
import { EMAIL_PORT } from '../../integrations/email/email.port';
import type { EmailPort } from '../../integrations/email/email.port';
import { staffAddedEmail, staffInvitationEmail } from './event-staff-emails';
import { toInvitedEntry, toMemberEntry } from './event-staff.mapper';
import { EventStaffRepository, type StaffEvent } from './event-staff.repository';
import { MembershipsRepository } from './memberships.repository';
import { assertRoleWithinActorCapabilities } from './memberships.rules';

const INVITATION_TTL_DAYS = 7;

/**
 * The check-in agents of an event. Somebody new receives an invitation; somebody who is
 * already an agent of the organisation is added at once. Either way they only ever reach
 * the events they were added to.
 */
@Injectable()
export class EventStaffService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly tenantContext: TenantContextService,
    private readonly repository: EventStaffRepository,
    private readonly memberships: MembershipsRepository,
    private readonly audit: AuditService,
    private readonly config: ConfigService<Env, true>,
    @Inject(EMAIL_PORT) private readonly email: EmailPort,
  ) {}

  list(eventId: string): Promise<EventStaffEntry[]> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      await this.requireEvent(tx, tenant.organizationId, eventId);
      const members = await this.repository.listAssignments(tx, tenant.organizationId, eventId);
      const pending = await this.repository.listPending(tx, tenant.organizationId, eventId);
      return [...members.map(toMemberEntry), ...pending.map(toInvitedEntry)];
    });
  }

  async add(eventId: string, input: AddEventStaffRequest): Promise<EventStaffEntry> {
    const token = generateOpaqueToken();
    // Identity lookup outside the tenant transaction: it must not need a second connection.
    const user = await this.memberships.findUserByEmail(input.email);

    const { entry, event } = await this.tenantTransaction.withTenant(async (tx, tenant) => {
      const found = await this.requireEvent(tx, tenant.organizationId, eventId);
      const role = await this.repository.findCheckInRole(tx, tenant.organizationId);
      if (!role) throw AppException.badRequest('invalid_reference', 'This workspace has no check-in role.');

      assertRoleWithinActorCapabilities(
        this.tenantContext.getOrThrow().capabilities ?? [],
        await this.memberships.listOrganizationCapabilityKeys(tx, tenant.organizationId),
        role.permissions.map((item) => item.permission.key),
      );

      const member = user ? await this.repository.findMemberByUser(tx, tenant.organizationId, user.id) : null;
      if (member) {
        if (member.role.key !== SYSTEM_ROLES.checkInStaff) {
          throw AppException.conflict('member_exists', 'That person already manages this workspace and can scan.');
        }
        if (await this.repository.findAssignmentOfMember(tx, tenant.organizationId, eventId, member.id)) {
          throw AppException.conflict('staff_exists', 'That person is already on this event.');
        }
        const row = await this.repository.assign(tx, { organizationId: tenant.organizationId, eventId, memberId: member.id });
        return { entry: toMemberEntry(row), event: found };
      }

      if (await this.repository.findPendingFor(tx, tenant.organizationId, eventId, input.email)) {
        throw AppException.conflict('invitation_pending', 'An invitation is already pending for that address.');
      }
      const invitation = await this.memberships.createInvitation(tx, {
        organizationId: tenant.organizationId,
        eventId,
        email: input.email,
        roleId: role.id,
        tokenHash: hashOpaqueToken(token),
        invitedByUserId: tenant.userId,
        expiresAt: new Date(Date.now() + INVITATION_TTL_DAYS * 86_400_000),
      });
      return { entry: toInvitedEntry(invitation), event: found };
    });

    await this.audit.record({
      action: entry.kind === 'INVITED' ? AUDIT_ACTIONS.memberInvited : AUDIT_ACTIONS.eventStaffAdded,
      targetType: 'event',
      targetId: eventId,
      metadata: { email: entry.email, role: SYSTEM_ROLES.checkInStaff },
    });
    await this.notify(entry, event, token);
    return entry;
  }

  /** `id` names an assignment or a pending invitation of this event. */
  async remove(eventId: string, id: string): Promise<void> {
    await this.tenantTransaction.withTenant(async (tx, tenant) => {
      const assignment = await this.repository.findAssignment(tx, tenant.organizationId, eventId, id);
      if (assignment) {
        await this.repository.unassign(tx, tenant.organizationId, assignment);
        return;
      }
      if ((await this.repository.revokePending(tx, tenant.organizationId, eventId, id)) === 0) {
        throw AppException.notFound('not_found', 'This person is not on the event.');
      }
    });

    await this.audit.record({ action: AUDIT_ACTIONS.eventStaffRemoved, targetType: 'event', targetId: eventId, metadata: { id } });
  }

  private async requireEvent(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<StaffEvent> {
    const event = await this.repository.findEvent(tx, organizationId, eventId);
    if (!event) throw AppException.notFound('not_found', 'Event not found.');
    return event;
  }

  private notify(entry: EventStaffEntry, event: StaffEvent, token: string): Promise<unknown> {
    const web = this.config.get('WEB_APP_URL', { infer: true });
    const shared = { to: entry.email, event: event.name, organization: event.organization.name };
    return this.email.send(
      entry.kind === 'INVITED'
        ? staffInvitationEmail({ ...shared, url: `${web}/invitation?token=${token}`, days: INVITATION_TTL_DAYS })
        : staffAddedEmail({ ...shared, url: `${web}/organisation/${event.organization.slug}/evenements/${event.slug}/scanner` }),
    );
  }
}
