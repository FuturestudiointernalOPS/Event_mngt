import { describe, expect, it } from 'vitest';
import { badgeTemplateFor, BADGE_TEMPLATES } from '@event-platform/shared';
import { initialsOf, truncate } from './badge-canvas';
import { headlineOf } from './badge-image';

describe('badge text', () => {
  it('cuts a long event name with an ellipsis and leaves a short one alone', () => {
    const fits = (value: string) => value.length <= 14;
    expect(truncate('Expo Art', fits)).toBe('Expo Art');
    expect(truncate('presentation de tout ce qu’on a fait', fits)).toBe('presentation…');
  });

  it('uses initials when there is no photo', () => {
    expect(initialsOf('  melina  more ')).toBe('MM');
    expect(initialsOf('Ama')).toBe('A');
  });
});

describe('badge design', () => {
  it('gives different events different layouts without any choice', () => {
    const picked = new Set(['summit', 'gala', 'expo', 'meetup', 'forum', 'camp', 'demo-day', 'job-fair'].map((slug) => badgeTemplateFor(null, slug)));
    expect(picked.size).toBeGreaterThan(2);
    expect(badgeTemplateFor(null, 'summit')).toBe(badgeTemplateFor(undefined, 'summit'));
  });

  it('follows the organiser', () => {
    for (const template of BADGE_TEMPLATES) expect(badgeTemplateFor({ template }, 'summit')).toBe(template);
    expect(headlineOf({ category: 'vip', design: { headline: 'STAFF' } })).toBe('STAFF');
    expect(headlineOf({ category: 'vip', design: null })).toBe('PASS VIP');
  });
});
