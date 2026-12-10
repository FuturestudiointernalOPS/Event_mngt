import { describe, expect, it } from 'vitest';
import { composeTitle } from './page-title';

describe('composeTitle', () => {
  it('puts the page first and does not repeat the organisation', () => {
    expect(composeTitle('  Events ', 'Elma Tech')).toBe('Events · Elma Tech');
    expect(composeTitle('Elma Tech', 'Elma Tech')).toBe('Elma Tech');
    expect(composeTitle(null, 'Elma Tech')).toBe('Elma Tech');
  });
});
