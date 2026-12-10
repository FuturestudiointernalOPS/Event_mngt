import {
  badgeDesignSchema,
  type BadgeDesign,
  type BrandOverrides,
  type EventDetail,
  type EventSummary,
} from '@event-platform/shared';
import type { Event, EventModule } from '../../database/prisma-client';

/** Row shapes the mappers accept. Named so the Prisma payload stays in one place. */
export type EventWithModules = Event & { modules: EventModule[] };
export type EventWithEditionCount = Event & { _count: { editions: number } };

/**
 * Null when nothing is overridden: the event then shows the workspace branding.
 * Only the colours actually set appear, so the client can tell "unset" from "black".
 */
export function toBrandOverrides(event: Event): BrandOverrides | null {
  const overrides: BrandOverrides = {
    ...(event.brandPrimaryColor ? { primaryColor: event.brandPrimaryColor } : {}),
    ...(event.brandSecondaryColor ? { secondaryColor: event.brandSecondaryColor } : {}),
    ...(event.brandAccentColor ? { accentColor: event.brandAccentColor } : {}),
  };

  return Object.keys(overrides).length > 0 ? overrides : null;
}

/** Stored JSON is read back through the contract: an unreadable value means automatic. */
export function toBadgeDesign(value: unknown): BadgeDesign | null {
  const parsed = badgeDesignSchema.safeParse(value);
  return parsed.success && Object.keys(parsed.data).length > 0 ? parsed.data : null;
}

export function toSummary(event: EventWithEditionCount): EventSummary {
  return {
    id: event.id,
    organizationId: event.organizationId,
    slug: event.slug,
    name: event.name,
    status: event.status,
    visibility: event.visibility,
    format: event.format,
    timeZone: event.timeZone,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    publishedAt: event.publishedAt ? event.publishedAt.toISOString() : null,
    editionCount: event._count.editions,
  };
}

export function toDetail(event: EventWithModules): EventDetail {
  return {
    id: event.id,
    organizationId: event.organizationId,
    slug: event.slug,
    name: event.name,
    status: event.status,
    visibility: event.visibility,
    format: event.format,
    timeZone: event.timeZone,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    publishedAt: event.publishedAt ? event.publishedAt.toISOString() : null,
    description: event.description,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    meetingUrl: event.meetingUrl,
    parentEventId: event.parentEventId,
    registrationOpensAt: event.registrationOpensAt
      ? event.registrationOpensAt.toISOString()
      : null,
    registrationClosesAt: event.registrationClosesAt
      ? event.registrationClosesAt.toISOString()
      : null,
    enabledModules: event.modules.filter((module) => module.enabled).map((m) => m.moduleKey),
    bannerUrl: event.bannerUrl,
    brandOverrides: toBrandOverrides(event),
    badgeDesign: toBadgeDesign(event.badgeDesign),
  };
}
