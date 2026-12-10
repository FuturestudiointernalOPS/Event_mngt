import { Injectable } from '@nestjs/common';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';

export interface StaffEvent {
  id: string;
  name: string;
  slug: string;
  organization: { name: string; slug: string };
}

export interface AssignmentRow {
  id: string;
  member: { user: { email: string; displayName: string | null } };
}

export interface PendingRow {
  id: string;
  email: string;
  expiresAt: Date;
}

const ASSIGNMENT_SELECT = {
  id: true,
  member: { select: { user: { select: { email: true, displayName: true } } } },
} as const;

/** The check-in agents of one event: assignments and invitations still open. */
@Injectable()
export class EventStaffRepository {
  findEvent(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<StaffEvent | null> {
    return tx.event.findFirst({
      where: { id: eventId, organizationId },
      select: { id: true, name: true, slug: true, organization: { select: { name: true, slug: true } } },
    });
  }

  listAssignments(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<AssignmentRow[]> {
    return tx.eventStaff.findMany({
      where: { organizationId, eventId },
      orderBy: { createdAt: 'asc' },
      select: ASSIGNMENT_SELECT,
    });
  }

  listPending(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<PendingRow[]> {
    return tx.invitation.findMany({
      where: { organizationId, eventId, consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, expiresAt: true },
    });
  }

  findCheckInRole(tx: TenantPrismaClient, organizationId: string): Promise<{ id: string; permissions: Array<{ permission: { key: string } }> } | null> {
    return tx.organizationRole.findFirst({
      where: { organizationId, key: 'checkin_staff' },
      select: { id: true, permissions: { select: { permission: { select: { key: true } } } } },
    });
  }

  findMemberByUser(tx: TenantPrismaClient, organizationId: string, userId: string): Promise<{ id: string; role: { key: string } } | null> {
    return tx.organizationMember.findFirst({
      where: { organizationId, userId },
      select: { id: true, role: { select: { key: true } } },
    });
  }

  findPendingFor(tx: TenantPrismaClient, organizationId: string, eventId: string, email: string): Promise<{ id: string } | null> {
    return tx.invitation.findFirst({
      // A pending team invitation counts too: only one of the two could ever be accepted.
      where: { organizationId, email, consumedAt: null, expiresAt: { gt: new Date() }, OR: [{ eventId }, { eventId: null }] },
      select: { id: true },
    });
  }

  findAssignment(tx: TenantPrismaClient, organizationId: string, eventId: string, id: string): Promise<{ id: string; memberId: string } | null> {
    return tx.eventStaff.findFirst({ where: { id, organizationId, eventId }, select: { id: true, memberId: true } });
  }

  findAssignmentOfMember(tx: TenantPrismaClient, organizationId: string, eventId: string, memberId: string): Promise<{ id: string } | null> {
    return tx.eventStaff.findFirst({ where: { organizationId, eventId, memberId }, select: { id: true } });
  }

  assign(tx: TenantPrismaClient, data: { organizationId: string; eventId: string; memberId: string }): Promise<AssignmentRow> {
    return tx.eventStaff.create({ data, select: ASSIGNMENT_SELECT });
  }

  /** Removes the assignment; an agent left without any event leaves the workspace. */
  async unassign(tx: TenantPrismaClient, organizationId: string, assignment: { id: string; memberId: string }): Promise<void> {
    await tx.eventStaff.deleteMany({ where: { id: assignment.id, organizationId } });
    const remaining = await tx.eventStaff.count({ where: { organizationId, memberId: assignment.memberId } });
    if (remaining === 0) {
      await tx.organizationMember.deleteMany({
        where: { id: assignment.memberId, organizationId, role: { key: 'checkin_staff' } },
      });
    }
  }

  /** Somebody who now manages the workspace is no longer listed on a door team. */
  async clearAssignments(tx: TenantPrismaClient, organizationId: string, memberId: string): Promise<void> {
    await tx.eventStaff.deleteMany({ where: { organizationId, memberId } });
  }

  /** A removed person must not come back through a link they still hold. */
  async revokeInvitationsFor(tx: TenantPrismaClient, organizationId: string, email: string): Promise<void> {
    await tx.invitation.deleteMany({ where: { organizationId, email, consumedAt: null } });
  }

  async revokePending(tx: TenantPrismaClient, organizationId: string, eventId: string, id: string): Promise<number> {
    const result = await tx.invitation.deleteMany({ where: { id, organizationId, eventId, consumedAt: null } });
    return result.count;
  }
}
