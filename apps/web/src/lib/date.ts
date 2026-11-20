export function formatDateTime(
  isoValue: string,
  timeZone: string,
  locale: 'fr' | 'en',
): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(isoValue));
  } catch {
    return isoValue;
  }
}

export function formatDateRange(
  startsAt: string,
  endsAt: string,
  timeZone: string,
  locale: 'fr' | 'en',
): string {
  const start = formatDateTime(startsAt, timeZone, locale);
  const end = formatDateTime(endsAt, timeZone, locale);
  return `${start} → ${end}`;
}

/**
 * A datetime-local value as an ISO instant, or null when it is not a real date.
 * A year such as 76789 parses to an invalid Date, whose toISOString() would throw.
 */
export function datetimeLocalToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date.getFullYear() > 9999 ? null : date.toISOString();
}
