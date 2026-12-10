import { useEffect, useRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { addDays, addMonths, fromDay, isOutside, monthWeeks, today, weekday } from './date-grid';

const MOVES: Record<string, (day: string) => string> = {
  ArrowLeft: (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp: (day) => addDays(day, -7),
  ArrowDown: (day) => addDays(day, 7),
  PageUp: (day) => addMonths(day, -1),
  PageDown: (day) => addMonths(day, 1),
  Home: (day) => addDays(day, -weekday(day)),
  End: (day) => addDays(day, 6 - weekday(day)),
};

/** The month as a keyboard-navigable grid: one tab stop, arrows move between days. */
export function CalendarGrid({
  cursor,
  selected,
  min,
  max,
  locale,
  onMove,
  onPick,
}: {
  cursor: string;
  selected: string;
  min?: string;
  max?: string;
  locale: string;
  onMove: (day: string) => void;
  onPick: (day: string) => void;
}): JSX.Element {
  const grid = useRef<HTMLTableElement>(null);
  const keyboard = useRef(true);
  const format = (day: string, options: Intl.DateTimeFormatOptions): string =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(fromDay(day));

  // Focus the current day when the panel opens and after a keyboard move only.
  useEffect(() => {
    if (!keyboard.current) return;
    keyboard.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${cursor}"]`)?.focus();
  }, [cursor]);

  function onKeyDown(event: KeyboardEvent): void {
    const move = MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    keyboard.current = true;
    onMove(move(cursor));
  }

  const weeks = monthWeeks(cursor);

  return (
    <table ref={grid} role="grid" className="w-full table-fixed text-center" onKeyDown={onKeyDown}>
      <thead>
        <tr>
          {(weeks[0] ?? []).map((day) => (
            <th key={day} scope="col" abbr={format(day, { weekday: 'long' })} className="pb-1 text-xs font-semibold text-muted">
              {format(day, { weekday: 'narrow' })}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0]}>
            {week.map((day) => {
              const outside = isOutside(day, min, max);
              return (
                <td key={day} aria-selected={day === selected}>
                  <button
                    type="button"
                    data-day={day}
                    tabIndex={day === cursor ? 0 : -1}
                    aria-label={format(day, { dateStyle: 'full' })}
                    aria-disabled={outside || undefined}
                    aria-current={day === today() ? 'date' : undefined}
                    onClick={() => {
                      if (!outside) onPick(day);
                    }}
                    className={cn(
                      'mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60',
                      day.slice(0, 7) !== cursor.slice(0, 7) && 'text-muted',
                      day === today() && 'border border-brand-primary',
                      day === selected ? 'bg-brand-primary font-semibold text-on-primary' : 'hover:bg-primary-soft',
                      outside && 'cursor-not-allowed opacity-35 hover:bg-transparent',
                    )}
                  >
                    {Number(day.slice(8))}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
