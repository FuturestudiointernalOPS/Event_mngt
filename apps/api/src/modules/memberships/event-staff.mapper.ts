import type { EventStaffEntry } from '@event-platform/shared';
import type { AssignmentRow, PendingRow } from './event-staff.repository';

export function toMemberEntry(row: AssignmentRow): EventStaffEntry {
  return {
    id: row.id,
    kind: 'MEMBER',
    email: row.member.user.email,
    displayName: row.member.user.displayName,
    expiresAt: null,
  };
}

export function toInvitedEntry(row: PendingRow): EventStaffEntry {
  return { id: row.id, kind: 'INVITED', email: row.email, displayName: null, expiresAt: row.expiresAt.toISOString() };
}
