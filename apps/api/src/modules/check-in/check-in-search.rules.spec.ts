import { describe, expect, it } from 'vitest';
import { searchTerms } from './check-in-search.rules';

describe('searchTerms', () => {
  it('splits a full name into words that must all match', () => {
    expect(searchTerms('  Ada   Lovelace ')).toEqual(['Ada', 'Lovelace']);
  });

  it('ignores empty input and caps the number of words', () => {
    expect(searchTerms('   ')).toEqual([]);
    expect(searchTerms('a b c d e f g')).toHaveLength(5);
  });
});
