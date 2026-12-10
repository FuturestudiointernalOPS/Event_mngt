import { z } from 'zod';
import { brandColorSchema } from './workspace';

/** The badge layouts the browser knows how to draw. */
export const BADGE_TEMPLATES = ['lanyard', 'band', 'night', 'frame'] as const;
export const badgeTemplateSchema = z.enum(BADGE_TEMPLATES);
export type BadgeTemplate = z.infer<typeof badgeTemplateSchema>;

/**
 * What an organiser chose for the badges of one event. Every part is optional: a missing
 * template is picked automatically, missing colours follow the event's colours.
 */
export const badgeDesignSchema = z.object({
  template: badgeTemplateSchema.optional(),
  mainColor: brandColorSchema.optional(),
  accentColor: brandColorSchema.optional(),
  headline: z.string().trim().max(24).optional(),
});
export type BadgeDesign = z.infer<typeof badgeDesignSchema>;

/**
 * The layout of an event's badges. Without a choice it follows the event's name, so two
 * events look different without anyone doing anything, and one event always looks the same.
 */
export function badgeTemplateFor(design: BadgeDesign | null | undefined, eventSlug: string): BadgeTemplate {
  if (design?.template) return design.template;
  let hash = 0;
  for (const char of eventSlug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return BADGE_TEMPLATES[hash % BADGE_TEMPLATES.length] as BadgeTemplate;
}
