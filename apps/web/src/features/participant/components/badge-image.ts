import QRCode from 'qrcode';

export interface BadgeContent {
  payload: string;
  name: string;
  eventName: string;
  category: string | null;
  reference: string;
  /** Data URL of the holder's photo. Stays in the browser; without it their initials show. */
  photo?: string | null;
}

const WIDTH = 640;
const HEIGHT = 1000;
const INK = '#17121a';

/** Shortens a text until it fits, ending with an ellipsis. */
export function truncate(text: string, fits: (value: string) => boolean): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (fits(clean)) return clean;
  let end = clean.length;
  while (end > 1 && !fits(`${clean.slice(0, end).trimEnd()}…`)) end -= 1;
  return `${clean.slice(0, end).trimEnd()}…`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase();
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

function shape(context: CanvasRenderingContext2D, color: string, points: Array<[number, number]>): void {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.closePath();
  context.fill();
}

/**
 * The lanyard badge: pass type, round photo, name tag, QR code
 * and coloured facets at the foot. Drawn entirely in the browser.
 */
export async function renderBadge(badge: BadgeContent): Promise<string | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const primary = brand('--brand-primary', '#6a45f5');
  const secondary = brand('--brand-secondary', '#4a2fc4');
  const accent = brand('--brand-accent', '#9b5cf0');
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  context.beginPath();
  context.roundRect(0, 0, WIDTH, HEIGHT, 56);
  context.clip();
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, WIDTH, HEIGHT);

  // Lanyard slot.
  context.fillStyle = '#d9d4dd';
  context.beginPath();
  context.roundRect(WIDTH / 2 - 70, 28, 140, 24, 12);
  context.fill();

  context.fillStyle = INK;
  context.font = '800 38px sans-serif';
  context.fillText(truncate(`PASS ${(badge.category ?? '').toUpperCase()}`.trim(), (v) => context.measureText(v).width <= 480), WIDTH / 2, 104);

  // Round photo with its ring.
  const centre = { x: WIDTH / 2, y: 292, r: 150 };
  context.save();
  context.beginPath();
  context.arc(centre.x, centre.y, centre.r, 0, Math.PI * 2);
  context.clip();
  if (badge.photo) {
    const photo = await load(badge.photo);
    const side = Math.min(photo.width, photo.height);
    context.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, centre.x - centre.r, centre.y - centre.r, centre.r * 2, centre.r * 2);
  } else {
    context.fillStyle = '#eee9f4';
    context.fillRect(centre.x - centre.r, centre.y - centre.r, centre.r * 2, centre.r * 2);
    context.fillStyle = primary;
    context.font = '800 110px sans-serif';
    context.fillText(initialsOf(badge.name), centre.x, centre.y);
  }
  context.restore();
  context.strokeStyle = INK;
  context.lineWidth = 7;
  context.beginPath();
  context.arc(centre.x, centre.y, centre.r, 0, Math.PI * 2);
  context.stroke();

  // Name tag.
  context.font = '700 36px sans-serif';
  const name = truncate(badge.name.toUpperCase(), (v) => context.measureText(v).width <= 440);
  const tag = Math.max(260, context.measureText(name).width + 56);
  context.fillStyle = primary;
  context.beginPath();
  context.roundRect((WIDTH - tag) / 2, 466, tag, 68, 14);
  context.fill();
  context.fillStyle = '#ffffff';
  context.fillText(name, WIDTH / 2, 501);

  // Facets first, the code on its own white square above them so it always scans.
  shape(context, accent, [[0, 700], [WIDTH, 930], [WIDTH, HEIGHT], [0, HEIGHT]]);
  shape(context, primary, [[0, 800], [430, HEIGHT], [0, HEIGHT]]);
  shape(context, secondary, [[WIDTH, 820], [WIDTH, HEIGHT], [250, HEIGHT]]);
  context.fillStyle = '#ffffff';
  context.fillRect(WIDTH / 2 - 163, 556, 326, 326);
  const qr = await load(await QRCode.toDataURL(badge.payload, { margin: 1, width: 320, errorCorrectionLevel: 'M' }));
  context.drawImage(qr, WIDTH / 2 - 160, 559, 320, 320);

  context.fillStyle = '#ffffff';
  context.font = '600 30px monospace';
  context.fillText(badge.reference, WIDTH / 2, 960);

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
