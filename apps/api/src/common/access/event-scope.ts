import { AppException } from '../app-exception';
import type { TenantAccess } from '../types/authenticated-user';

/**
 * Narrows a membership to some events. This is not a permission: capabilities still decide
 * what may be done, the scope only decides on which events.
 */
export function assertEventInScope(access: TenantAccess, eventRef: unknown): void {
  if (!access.eventScope || typeof eventRef !== 'string') return;

  const reachable = access.eventScope.some((event) => event.id === eventRef || event.slug === eventRef);

  if (!reachable) {
    // Same answer as a missing event: an agent learns nothing about the others.
    throw AppException.notFound('not_found', 'Event not found.');
  }
}
