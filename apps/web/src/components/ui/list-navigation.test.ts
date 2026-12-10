import { describe, expect, it } from 'vitest';
import { edge, findByPrefix, step } from './list-navigation';

const options = [
  { value: 'a', label: 'Agriculture', disabled: false },
  { value: 'x', label: 'Fermé', disabled: true },
  { value: 'e', label: 'Éducation', disabled: false },
];

describe('list navigation', () => {
  it('skips disabled options and stops at the ends', () => {
    expect(step(options, 0, 1)).toBe(2);
    expect(step(options, 2, 1)).toBe(2);
    expect(step(options, 2, -1)).toBe(0);
    expect(edge(options, 'first')).toBe(0);
    expect(edge(options, 'last')).toBe(2);
  });

  it('finds by typed prefix without caring about accents', () => {
    expect(findByPrefix(options, 'edu')).toBe(2);
    expect(findByPrefix(options, 'fer')).toBe(-1);
    expect(findByPrefix(options, '')).toBe(-1);
  });
});
