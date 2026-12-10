import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from './button';
import { CalendarGrid } from './CalendarGrid';
import { addMonths, isOutside, joinTime, splitValue, today } from './date-grid';
import { Select } from './Select';

const FIELD = 'h-10 rounded-brand border border-control bg-brand-surface px-2 text-sm';
const DEFAULT_TIME = '09:00';

/** Drop-down calendar in the site's style, with the hour when the field needs one. */
export function CalendarPanel({
  value,
  withTime,
  min,
  max,
  onChange,
  onClose,
}: {
  value: string;
  withTime: boolean;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
  onClose: () => void;
}): JSX.Element {
  const { t, locale } = useI18n();
  const { day, time } = splitValue(value);
  const [cursor, setCursor] = useState(() => day || (min ? min.slice(0, 10) : today()));
  const [hours = '09', minutes = '00'] = (time || DEFAULT_TIME).split(':');
  const panel = useRef<HTMLDivElement>(null);

  // A field low on the page opens its panel below the fold: bring it into view.
  useEffect(() => {
    panel.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  const months = Array.from({ length: 12 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, index, 1))),
  );
  const [year = '', month = '01'] = cursor.split('-');

  const emit = (nextDay: string, nextTime: string): void => onChange(withTime ? `${nextDay}T${nextTime}` : nextDay);

  function pick(next: string): void {
    setCursor(next);
    emit(next, time || DEFAULT_TIME);
    if (!withTime) onClose();
  }

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={t('date.dialog')}
      className="absolute left-0 top-full z-40 mt-1.5 w-[min(20rem,90vw)] space-y-3 rounded-card border border-line-strong bg-brand-surface p-3 font-normal text-brand-text shadow-[var(--shadow-pop)]"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
        // Enter in the year or time boxes must not submit the surrounding form.
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
    >
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="w-9 px-0" aria-label={t('date.previous')} onClick={() => setCursor(addMonths(cursor, -1))}>‹</Button>
        <Select
          aria-label={t('date.month')}
          className="flex-1 [&>button]:h-10 [&>button]:text-sm [&>button]:capitalize [&_li]:capitalize"
          value={String(Number(month))}
          onChange={(event) => setCursor(addMonths(cursor, Number(event.target.value) - Number(month)))}
        >
          {months.map((name, index) => <option key={name} value={String(index + 1)}>{name}</option>)}
        </Select>
        <input
          type="number"
          aria-label={t('date.year')}
          className={`${FIELD} w-20`}
          min={1900}
          max={9999}
          defaultValue={Number(year)}
          key={year}
          onBlur={(event) => {
            const next = Number(event.target.value);
            if (next >= 1900 && next <= 9999) setCursor(addMonths(cursor, (next - Number(year)) * 12));
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <Button variant="ghost" size="sm" className="w-9 px-0" aria-label={t('date.next')} onClick={() => setCursor(addMonths(cursor, 1))}>›</Button>
      </div>

      <CalendarGrid cursor={cursor} selected={day} min={min} max={max} locale={locale} onMove={setCursor} onPick={pick} />

      {withTime ? (
        <div className="flex items-center gap-2 border-t border-line pt-3 text-sm">
          <span className="font-semibold">{t('date.time')}</span>
          <input
            type="number"
            aria-label={t('date.hours')}
            className={`${FIELD} ml-auto w-16 text-center`}
            min={0}
            max={23}
            value={Number(hours)}
            onChange={(event) => emit(day || cursor, joinTime(event.target.valueAsNumber, Number(minutes)))}
          />
          <span aria-hidden="true">:</span>
          <input
            type="number"
            aria-label={t('date.minutes')}
            className={`${FIELD} w-16 text-center`}
            min={0}
            max={59}
            step={5}
            value={Number(minutes)}
            onChange={(event) => emit(day || cursor, joinTime(Number(hours), event.target.valueAsNumber))}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => { onChange(''); onClose(); }}>{t('date.clear')}</Button>
        <Button variant="ghost" size="sm" disabled={isOutside(today(), min, max)} onClick={() => pick(today())}>{t('date.today')}</Button>
        {withTime ? <Button size="sm" onClick={onClose}>{t('date.done')}</Button> : null}
      </div>
    </div>
  );
}
