import { badgeTemplateFor, type BadgeDesign } from '@event-platform/shared';
import QRCode from 'qrcode';
import { HEIGHT, WIDTH } from './badge-canvas';
import { BADGE_LAYOUTS } from './badge-templates';

export interface BadgeContent {
  payload: string;
  name: string;
  eventName: string;
  category: string | null;
  reference: string;
  /** Data URL of the holder's photo. Stays in the browser; without it their initials show. */
  photo?: string | null;
  /** The organiser's choices; without them the layout follows the event. */
  design?: BadgeDesign | null;
  eventSlug?: string;
}

async function load(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** The organisation's colours as applied on the page. */
function brand(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

export function headlineOf(badge: Pick<BadgeContent, 'design' | 'category'>): string {
  return badge.design?.headline?.trim() || `PASS ${(badge.category ?? '').toUpperCase()}`.trim();
}

export async function renderBadge(badge: BadgeContent): Promise<string | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.beginPath();
  context.roundRect(0, 0, WIDTH, HEIGHT, 56);
  context.clip();

  const qr = await load(await QRCode.toDataURL(badge.payload, { margin: 1, width: 320, errorCorrectionLevel: 'M' }));
  BADGE_LAYOUTS[badgeTemplateFor(badge.design, badge.eventSlug ?? badge.eventName)]({
    context,
    qr,
    photo: badge.photo ? await load(badge.photo) : null,
    name: badge.name,
    eventName: badge.eventName,
    category: badge.category,
    reference: badge.reference,
    headline: headlineOf(badge),
    main: badge.design?.mainColor ?? brand('--brand-primary', '#6a45f5'),
    accent: badge.design?.accentColor ?? brand('--brand-accent', '#9b5cf0'),
  });

  return canvas.toDataURL('image/png');
}

export async function downloadBadge(badge: BadgeContent): Promise<void> {
  const url = await renderBadge(badge);
  if (!url) return;
  const link = document.createElement('a');
  link.href = url;
  link.download = `badge-${badge.reference}.png`;
  link.click();
}
