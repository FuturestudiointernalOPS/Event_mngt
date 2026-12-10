import { type BadgeDesign, Branding, DEFAULT_BRANDING, Locale } from '@event-platform/shared';
import { toBranding, toLocale } from '../../common/utils/branding';
import { EventStatus, EventVisibility, Prisma } from '../../database/prisma-client';
import { toBadgeDesign } from './events.mapper';

/**
 * The public event read model.
 *
 * Visibility is enforced in the query, never by hiding fields in the client. The select
 * and the mapper live together so the projection cannot drift from what it promises.
 */

export const PUBLIC_VISIBILITIES: EventVisibility[] = [
  EventVisibility.PUBLIC,
  EventVisibility.UNLISTED,
];

export const NON_PUBLIC_STATUSES: EventStatus[] = [
  EventStatus.DRAFT,
  EventStatus.CANCELLED,
  EventStatus.ARCHIVED,
];

export const PUBLIC_EVENT_CONTEXT_SELECT = {
  slug: true,
  name: true,
  description: true,
  format: true,
  visibility: true,
  timeZone: true,
  startsAt: true,
  endsAt: true,
  venueName: true,
  venueAddress: true,
  bannerUrl: true,
  badgeDesign: true,
  modules: { where: { moduleKey: 'showcase', enabled: true }, select: { moduleKey: true } },
  brandPrimaryColor: true,
  brandSecondaryColor: true,
  brandAccentColor: true,
  organization: {
    select: {
      slug: true,
      name: true,
      branding: true,
      settings: { select: { defaultLocale: true } },
    },
  },
} as const satisfies Prisma.EventSelect;

export type PublicEventContextRow = Prisma.EventGetPayload<{
  select: typeof PUBLIC_EVENT_CONTEXT_SELECT;
}>;

export interface PublicEventContext {
  event: {
    slug: string;
    name: string;
    description: string | null;
    format: string;
    visibility: string;
    timeZone: string;
    startsAt: string;
    endsAt: string;
    venueName: string | null;
    venueAddress: string | null;
    bannerUrl: string | null;
    /** The public showcase page only exists when this module is on. */
    showcaseEnabled: boolean;
    badgeDesign: BadgeDesign | null;
  };
  organization: { slug: string; name: string };
  branding: Branding;
  locale: { default: Locale; supported: Locale[] };
}

/**
 * Event colour overrides win over the workspace colours; anything unset keeps the
 * workspace value. The merge lives in the public read model so every public page gets
 * the same theme without repeating the rule.
 */
export function mergeEventBranding(branding: Branding, row: PublicEventContextRow): Branding {
  return {
    ...branding,
    ...(row.brandPrimaryColor ? { primaryColor: row.brandPrimaryColor } : {}),
    ...(row.brandSecondaryColor ? { secondaryColor: row.brandSecondaryColor } : {}),
    ...(row.brandAccentColor ? { accentColor: row.brandAccentColor } : {}),
  };
}

export function toPublicContext(row: PublicEventContextRow): PublicEventContext {
  return {
    event: {
      slug: row.slug,
      name: row.name,
      description: row.description,
      format: row.format,
      visibility: row.visibility,
      timeZone: row.timeZone,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt.toISOString(),
      venueName: row.venueName,
      venueAddress: row.venueAddress,
      bannerUrl: row.bannerUrl,
      showcaseEnabled: row.modules.length > 0,
      badgeDesign: toBadgeDesign(row.badgeDesign),
    },
    organization: {
      slug: row.organization.slug,
      name: row.organization.name,
    },
    branding: mergeEventBranding(
      row.organization.branding ? toBranding(row.organization.branding) : { ...DEFAULT_BRANDING },
      row,
    ),
    locale: {
      default: toLocale(row.organization.settings?.defaultLocale),
      supported: ['fr', 'en'],
    },
  };
}
