import { describe, expect, it } from 'vitest';
import { initialsOf, truncate } from './badge-image';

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
