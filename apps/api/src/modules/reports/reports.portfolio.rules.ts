import type { OrganizationReport, OrganizationReportEvent } from '@event-platform/shared';
import type { EventRow } from './reports.rules';

export interface PortfolioEventRow extends EventRow {
  endsAt: Date;
  venueName: string | null;
  bannerUrl: string | null;
  /** Only the check-in module, and only when it is on. */
  modules: { moduleKey: string }[];
}

export interface RecentRegistrationRow {
  id: string;
  eventId: string;
  status: string;
  createdAt: Date;
  event: { name: string };
  category: { name: string } | null;
  person: { firstName: string; lastName: string; organizationName: string | null };
}

/**
 * Seats of an event: the sum of its active categories' capacities, or null as soon as
 * one category is unlimited (the event then has no finite ceiling to report against).
 */
export function capacityByEvent(
  rows: { eventId: string; capacity: number | null }[],
): Map<string, number | null> {
  const result = new Map<string, number | null>();
  for (const row of rows) {
    const current = result.get(row.eventId);
    if (current === null) continue;
    result.set(row.eventId, row.capacity === null ? null : (current ?? 0) + row.capacity);
  }
  return result;
}

export function portfolioEventExtras(
  event: PortfolioEventRow,
  capacities: Map<string, number | null>,
): Pick<OrganizationReportEvent, 'endsAt' | 'venueName' | 'bannerUrl' | 'capacity' | 'checkInEnabled'> {
  return {
    endsAt: event.endsAt.toISOString(),
    venueName: event.venueName,
    bannerUrl: event.bannerUrl,
    capacity: capacities.get(event.id) ?? null,
    checkInEnabled: event.modules.length > 0,
  };
}

/** Total seats across events that have a finite capacity; null when none does. */
export function totalCapacity(events: OrganizationReportEvent[]): number | null {
  const finite = events.filter((event) => event.capacity !== null);
  return finite.length === 0
    ? null
    : finite.reduce((sum, event) => sum + (event.capacity ?? 0), 0);
}

export function toRecentRegistrations(
  rows: RecentRegistrationRow[],
): OrganizationReport['recentRegistrations'] {
  return rows.map((row) => ({
    id: row.id,
    eventId: row.eventId,
    eventName: row.event.name,
    displayName: `${row.person.firstName} ${row.person.lastName}`.trim(),
    organizationName: row.person.organizationName,
    categoryName: row.category?.name ?? null,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  }));
}
