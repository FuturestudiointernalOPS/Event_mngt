import { describe, expect, it } from 'vitest';
import { addDays, addMonths, isOutside, joinTime, monthWeeks, splitValue } from './date-grid';

describe('date grid', () => {
  it('covers a month with Monday-first weeks', () => {
    const weeks = monthWeeks('2027-03-12');

    expect(weeks[0]?.[0]).toBe('2027-03-01');
    expect(weeks.at(-1)?.at(-1)).toBe('2027-04-04');
    expect(weeks.every((week) => week.length === 7)).toBe(true);
  });

  it('crosses months and years without losing a day', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
  });

  it('greys out days outside the bounds, ignoring their time', () => {
    expect(isOutside('2027-03-11', '2027-03-12T09:00')).toBe(true);
    expect(isOutside('2027-03-12', '2027-03-12T09:00')).toBe(false);
    expect(isOutside('2027-03-13', undefined, '2027-03-12')).toBe(true);
  });

  it('reads and writes field values', () => {
    expect(splitValue('2027-03-12T09:30')).toEqual({ day: '2027-03-12', time: '09:30' });
    expect(splitValue('')).toEqual({ day: '', time: '' });
    expect(joinTime(99, -4)).toBe('23:00');
    expect(joinTime(Number.NaN, 5)).toBe('00:05');
  });
});
