import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { cn } from '@/lib/cn';
import { CalendarPanel } from './CalendarPanel';
import { CONTROL_CLASSES } from './control-classes';
import { fromDay, splitValue } from './date-grid';

/**
 * Date or date-and-time field with the site's own calendar. A hidden native input holds the
 * value in its usual format, so forms, refs and `onChange` work as with `type="date"`.
 */
export const DateInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function DateInput(
  { id, className, type = 'date', min, max, disabled, 'aria-label': ariaLabel, 'aria-invalid': invalid, ...props },
  ref,
) {
  const { t, locale } = useI18n();
  const native = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => native.current as HTMLInputElement);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const valueId = useId();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const withTime = type === 'datetime-local';

  // The hidden input is the source of truth: a form reset or a new value shows here.
  useLayoutEffect(() => {
    setValue(native.current?.value ?? '');
  });

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent): void => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  function change(next: string): void {
    if (!native.current) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(native.current, next);
    native.current.dispatchEvent(new Event('input', { bubbles: true }));
    setValue(next);
  }

  const { day, time } = splitValue(value);
  const shown = day
    ? `${new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(fromDay(day))}${withTime && time ? ` · ${time}` : ''}`
    : t('date.choose');

  return (
    <div
      ref={container}
      className={cn('relative w-full', className)}
      onBlur={(event) => {
        // Tabbing out closes the panel; a click on its blank areas has no new target.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <input ref={native} type={type} min={min} max={max} disabled={disabled} tabIndex={-1} aria-hidden="true" className="sr-only" {...props} />
      <button
        ref={trigger}
        type="button"
        id={id}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={valueId}
        aria-invalid={invalid}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={cn(CONTROL_CLASSES, 'flex items-center justify-between gap-2 text-left', !day && 'text-muted')}
      >
        <span id={valueId} className="truncate">{shown}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
        </svg>
      </button>
      {open ? (
        <CalendarPanel
          value={value}
          withTime={withTime}
          min={typeof min === 'string' ? min : undefined}
          max={typeof max === 'string' ? max : undefined}
          onChange={change}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
});
