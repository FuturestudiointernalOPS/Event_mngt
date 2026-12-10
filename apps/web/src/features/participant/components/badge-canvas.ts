/** Drawing helpers shared by the badge layouts. Everything happens in the browser. */
export const WIDTH = 640;
export const HEIGHT = 1000;
export const INK = '#17121a';

/** What a layout needs to draw one badge. */
export interface BadgeArt {
  context: CanvasRenderingContext2D;
  name: string;
  eventName: string;
  /** The line at the top: the organiser's headline, or “PASS” and the category. */
  headline: string;
  category: string | null;
  reference: string;
  main: string;
  accent: string;
  photo: HTMLImageElement | null;
  qr: HTMLImageElement;
}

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

export function text(
  art: BadgeArt,
  value: string,
  y: number,
  options: { font: string; color: string; width?: number; x?: number },
): void {
  const { context } = art;
  context.font = options.font;
  context.fillStyle = options.color;
  const room = options.width ?? 520;
  context.fillText(truncate(value, (v) => context.measureText(v).width <= room), options.x ?? WIDTH / 2, y);
}

export function box(art: BadgeArt, color: string, x: number, y: number, width: number, height: number, radius = 0): void {
  art.context.fillStyle = color;
  art.context.beginPath();
  art.context.roundRect(x, y, width, height, radius);
  art.context.fill();
}

export function shape(art: BadgeArt, color: string, points: Array<[number, number]>): void {
  const { context } = art;
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.closePath();
  context.fill();
}

/** The holder's photo, or their initials; `radius` of half the size makes it round. */
export function portrait(art: BadgeArt, centreY: number, size: number, radius: number, ring: string): void {
  const { context, photo } = art;
  const x = WIDTH / 2 - size / 2;
  const y = centreY - size / 2;
  context.save();
  context.beginPath();
  context.roundRect(x, y, size, size, radius);
  context.clip();
  if (photo) {
    const side = Math.min(photo.width, photo.height);
    context.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, x, y, size, size);
  } else {
    context.fillStyle = '#eee9f4';
    context.fillRect(x, y, size, size);
    text(art, initialsOf(art.name), centreY, { font: `800 ${Math.round(size * 0.36)}px sans-serif`, color: art.main });
  }
  context.restore();
  context.strokeStyle = ring;
  context.lineWidth = 7;
  context.beginPath();
  context.roundRect(x, y, size, size, radius);
  context.stroke();
}

/** The code always sits on its own white square, so every layout stays scannable. */
export function code(art: BadgeArt, y: number, size: number): void {
  box(art, '#ffffff', WIDTH / 2 - size / 2 - 3, y - 3, size + 6, size + 6, 8);
  art.context.drawImage(art.qr, WIDTH / 2 - size / 2, y, size, size);
}
