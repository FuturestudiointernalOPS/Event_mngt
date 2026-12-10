import type { BadgeDesign, EventDetail } from '@event-platform/shared';

/** The design as staff must draw it: the event's own colours apply when none were picked. */
export function badgeDesignOf(event: Pick<EventDetail, 'badgeDesign' | 'brandOverrides'>): BadgeDesign {
  return {
    mainColor: event.brandOverrides?.primaryColor,
    accentColor: event.brandOverrides?.accentColor,
    ...event.badgeDesign,
  };
}
