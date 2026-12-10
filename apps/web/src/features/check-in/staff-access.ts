import { useQuery } from '@tanstack/react-query';
import { SYSTEM_ROLES } from '@event-platform/shared';
import { queryKeys } from '@/lib/query-keys';
import { eventsApi } from '@/services/events.api';
import { useSessionStore } from '@/stores/session.store';

interface Seat {
  roleKey: string;
}

/** An account whose only business here is the door. */
export const isDoorOnlyAccount = (memberships: readonly Seat[]): boolean =>
  memberships.length > 0 && memberships.every((seat) => seat.roleKey === SYSTEM_ROLES.checkInStaff);

/** After signing in, a seat that manages something comes before a door seat. */
export const preferredSeat = <T extends Seat>(memberships: readonly T[]): T | undefined =>
  memberships.find((seat) => seat.roleKey !== SYSTEM_ROLES.checkInStaff) ?? memberships[0];

/** Read from the session, so it still holds when the scanner is offline. */
export const useIsDoorStaff = (slug: string): boolean =>
  useSessionStore((state) =>
    state.memberships.some((seat) => seat.organizationSlug === slug && seat.roleKey === SYSTEM_ROLES.checkInStaff),
  );

/** The events an agent was put on: the API lists no others to them. */
export const useStaffEvents = (slug: string, enabled = true) =>
  useQuery({ queryKey: [...queryKeys.events(slug), 'staff'], queryFn: () => eventsApi.list(slug, {}), enabled });
