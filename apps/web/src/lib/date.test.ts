import { describe, expect, it } from 'vitest';
import { datetimeLocalToIso } from './date';

describe('datetimeLocalToIso', () => {
  it('converts a normal local date to an ISO instant', () => {
    expect(datetimeLocalToIso('2027-06-01T09:00')).toMatch(/^2027-06-01T\d{2}:00:00\.000Z$/);
  });

  it('returns null for an empty value', () => {
    expect(datetimeLocalToIso('')).toBeNull();
  });

  it('returns null instead of throwing for an impossible year', () => {
    expect(datetimeLocalToIso('76789-08-13T00:59')).toBeNull();
  });
});
