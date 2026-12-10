import { paths } from '@/lib/paths';
import type { OrganizationReport, OrganizationReportEvent } from '@event-platform/shared';

/** Approved registrations: the seats actually taken. */
export function seatsTaken(event: OrganizationReportEvent): number {
  return event.registrations.byStatus.APPROVED;
}

export function percent(part: number, whole: number): number {
  return whole > 0 ? Math.min(100, Math.round((part / whole) * 1000) / 10) : 0;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase();
}

/** "14 – 16 October 2025", collapsing the month and year when they match. */
export function shortDateRange(startsAt: string, endsAt: string, timeZone: string | undefined, locale: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const day = new Intl.DateTimeFormat(locale, { day: '2-digit', timeZone });
  const full = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'long', year: 'numeric', timeZone });
  if (full.format(start) === full.format(end)) return full.format(start);
  const sameMonth =
    new Intl.DateTimeFormat(locale, { month: 'numeric', year: 'numeric', timeZone }).format(start) ===
    new Intl.DateTimeFormat(locale, { month: 'numeric', year: 'numeric', timeZone }).format(end);
  if (!sameMonth) return `${full.format(start)} – ${full.format(end)}`;
  const monthYear = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone });
  return `${day.format(start)} – ${day.format(end)} ${monthYear.format(end)}`;
}

export function timeAgo(iso: string, locale: string, nowLabel: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  if (Math.abs(seconds) < 60) return nowLabel;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const minutes = Math.round(seconds / 60);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
}

/**
 * Where the registration figures lead: straight to the list when a single event holds them,
 * otherwise to the events, to choose which one.
 */
export function registrationsTarget(report: Pick<OrganizationReport, 'events'>, slug: string): string {
  const withPeople = report.events.filter((event) => event.registrations.total > 0);
  const only = withPeople.length === 1 ? withPeople[0] : undefined;
  return only ? paths.eventRegistrations(slug, only.slug) : paths.events(slug);
}

/** Meetings are counted across events: they have a screen of their own only when there is one event. */
export function meetingsTarget(report: Pick<OrganizationReport, 'events'>, slug: string): string | null {
  const only = report.events.length === 1 ? report.events[0] : undefined;
  return only ? `${paths.event(slug, only.slug)}/rencontres` : null;
}
