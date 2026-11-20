import { describe, expect, it } from 'vitest';
import { isShareable, shareLinks } from './share-links';

describe('shareLinks', () => {
  it('builds absolute addresses from the origin and the event slug', () => {
    expect(shareLinks('https://app.example.com/', 'summit').map((l) => l.url)).toEqual([
      'https://app.example.com/e/summit',
      'https://app.example.com/e/summit/register',
      'https://app.example.com/e/summit/showcase',
      'https://app.example.com/e/summit/wall',
    ]);
  });
});

describe('isShareable', () => {
  it('is false for a draft or a private event, true once published and visible', () => {
    expect(isShareable('DRAFT', 'PUBLIC')).toBe(false);
    expect(isShareable('PUBLISHED', 'PRIVATE')).toBe(false);
    expect(isShareable('PUBLISHED', 'PUBLIC')).toBe(true);
    expect(isShareable('REGISTRATION_OPEN', 'UNLISTED')).toBe(true);
  });
});
