/**
 * Calendar arithmetic on plain `YYYY-MM-DD` days, in the same format a native date input
 * uses. Everything is computed in UTC so no time zone can shift a day.
 */

const pad = (value: number, size = 2): string => String(value).padStart(size, '0');

export function toDay(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function fromDay(day: string): Date {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number);
  const result = new Date(Date.UTC(2000, month - 1, date));
  result.setUTCFullYear(year);
  return result;
}

export function today(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(day: string, count: number): string {
  const date = fromDay(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toDay(date);
}

/** Moves by whole months, keeping the day when the target month is long enough. */
export function addMonths(day: string, count: number): string {
  const date = fromDay(day);
  const wanted = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + count);
  const length = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(wanted, length));
  return toDay(date);
}

/** 0 for Monday, 6 for Sunday. */
export function weekday(day: string): number {
  return (fromDay(day).getUTCDay() + 6) % 7;
}

/** The weeks covering a month, Monday first, including the neighbouring days. */
export function monthWeeks(day: string): string[][] {
  const first = `${day.slice(0, 7)}-01`;
  const start = addDays(first, -weekday(first));
  const next = addMonths(first, 1);
  const weeks: string[][] = [];
  for (let monday = start; monday < next; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(monday, index)));
  }
  return weeks;
}

/** `min` and `max` may carry a time: only their day counts here. */
export function isOutside(day: string, min?: string, max?: string): boolean {
  return Boolean((min && day < min.slice(0, 10)) || (max && day > max.slice(0, 10)));
}

/** Splits a field value (`YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`). */
export function splitValue(value: string): { day: string; time: string } {
  const [day = '', time = ''] = value.split('T');
  return { day, time: time.slice(0, 5) };
}

export function joinTime(hours: number, minutes: number): string {
  const clamp = (value: number, top: number): number =>
    Number.isFinite(value) ? Math.min(top, Math.max(0, Math.trunc(value))) : 0;
  return `${pad(clamp(hours, 23))}:${pad(clamp(minutes, 59))}`;
}
