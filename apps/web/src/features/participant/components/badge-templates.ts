import type { BadgeTemplate } from '@event-platform/shared';
import { box, code, HEIGHT, INK, portrait, shape, text, truncate, WIDTH, type BadgeArt } from './badge-canvas';

const WHITE = '#ffffff';

/** The lanyard pass: slot, round photo, name tag and coloured facets at the foot. */
function lanyard(art: BadgeArt): void {
  const { context, main, accent } = art;
  box(art, WHITE, 0, 0, WIDTH, HEIGHT);
  box(art, '#d9d4dd', WIDTH / 2 - 70, 28, 140, 24, 12);
  text(art, art.headline, 104, { font: '800 38px sans-serif', color: INK, width: 480 });
  portrait(art, 292, 300, 150, INK);

  context.font = '700 36px sans-serif';
  const name = truncate(art.name.toUpperCase(), (v) => context.measureText(v).width <= 440);
  const tag = Math.max(260, context.measureText(name).width + 56);
  box(art, main, (WIDTH - tag) / 2, 466, tag, 68, 14);
  text(art, name, 501, { font: '700 36px sans-serif', color: WHITE });

  shape(art, accent, [[0, 700], [WIDTH, 930], [WIDTH, HEIGHT], [0, HEIGHT]]);
  shape(art, main, [[0, 800], [430, HEIGHT], [0, HEIGHT]]);
  shape(art, accent, [[WIDTH, 820], [WIDTH, HEIGHT], [250, HEIGHT]]);
  code(art, 559, 320);
  text(art, art.reference, 960, { font: '600 30px monospace', color: WHITE });
}

/** A large coloured band carries the event; the rest stays calm and white. */
function band(art: BadgeArt): void {
  const { main, accent } = art;
  box(art, WHITE, 0, 0, WIDTH, HEIGHT);
  box(art, main, 0, 0, WIDTH, 300);
  text(art, art.eventName, 100, { font: '800 46px sans-serif', color: WHITE });
  text(art, art.headline, 162, { font: '600 28px sans-serif', color: WHITE });
  box(art, accent, 0, 300, WIDTH, 14);
  portrait(art, 310, 232, 36, WHITE);
  text(art, art.name, 482, { font: '800 50px sans-serif', color: INK, width: 560 });
  text(art, art.category ?? '', 536, { font: '600 30px sans-serif', color: main });
  code(art, 584, 320);
  box(art, main, 0, 936, WIDTH, 64);
  text(art, art.reference, 969, { font: '600 30px monospace', color: WHITE });
}

/** Dark background, bright ring and stripe: made for evening events. */
function night(art: BadgeArt): void {
  const { main, accent } = art;
  box(art, INK, 0, 0, WIDTH, HEIGHT);
  box(art, main, 0, 0, 28, HEIGHT);
  box(art, accent, 28, 0, 10, HEIGHT);
  text(art, art.headline, 84, { font: '800 36px sans-serif', color: WHITE, width: 500 });
  box(art, accent, WIDTH / 2 - 60, 120, 120, 6, 3);
  portrait(art, 288, 270, 135, accent);
  text(art, art.name, 482, { font: '800 48px sans-serif', color: WHITE, width: 520 });
  text(art, art.eventName, 534, { font: '500 28px sans-serif', color: '#cfc6da', width: 500 });
  box(art, WHITE, WIDTH / 2 - 178, 580, 356, 356, 28);
  code(art, 598, 320);
  text(art, art.reference, 970, { font: '600 28px monospace', color: WHITE });
}

/** A thick coloured frame with the corners picked out in the second colour. */
function frame(art: BadgeArt): void {
  const { main, accent } = art;
  box(art, main, 0, 0, WIDTH, HEIGHT);
  box(art, WHITE, 28, 28, WIDTH - 56, HEIGHT - 56, 34);
  shape(art, accent, [[28, 28], [210, 28], [28, 210]]);
  shape(art, accent, [[WIDTH - 28, HEIGHT - 28], [WIDTH - 210, HEIGHT - 28], [WIDTH - 28, HEIGHT - 210]]);
  text(art, art.eventName, 98, { font: '800 32px sans-serif', color: INK, width: 420 });
  text(art, art.headline, 152, { font: '700 28px sans-serif', color: main, width: 420 });
  portrait(art, 308, 244, 28, main);
  text(art, art.name, 486, { font: '800 46px sans-serif', color: INK });
  text(art, art.category ?? '', 536, { font: '600 28px sans-serif', color: main });
  code(art, 576, 320);
  text(art, art.reference, 936, { font: '600 28px monospace', color: INK });
}

export const BADGE_LAYOUTS: Record<BadgeTemplate, (art: BadgeArt) => void> = { lanyard, band, night, frame };
