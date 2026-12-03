import { describe, expect, it } from 'vitest';
import { ensureUniqueSlug, slugify } from './slug';

describe('reserved web addresses', () => {
  it('never produces a name the web app already uses', async () => {
    expect(slugify('Nouveau')).toBe('nouveau-2');
    await expect(ensureUniqueSlug('Nouveau', async () => false)).resolves.toBe('nouveau-2');
  });

  it('leaves ordinary names alone', () => {
    expect(slugify('Nouveau départ')).toBe('nouveau-depart');
  });
});
