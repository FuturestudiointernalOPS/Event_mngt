import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { CONTROL_CLASSES } from './control-classes';
import { Listbox } from './Listbox';
import { edge, findByPrefix, step, type ListOption } from './list-navigation';

function readOptions(select: HTMLSelectElement | null): ListOption[] {
  return Array.from(select?.options ?? []).map((option) => ({
    value: option.value,
    label: option.textContent ?? '',
    disabled: option.disabled,
  }));
}

/** Sets the value so that React's `onChange` fires, as a choice in a native list would. */
function choose(select: HTMLSelectElement, value: string): void {
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set?.call(select, value);
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Drop-down list in the site's style instead of the operating system's menu.
 *
 * It takes the same props and `<option>` children as a native select, which stays in the page
 * (hidden) to hold the value: forms, refs and `onChange` keep working unchanged.
 */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { id, className, children, disabled, 'aria-label': ariaLabel, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...props },
  ref,
) {
  const native = useRef<HTMLSelectElement>(null);
  useImperativeHandle(ref, () => native.current as HTMLSelectElement);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ListOption[]>([]);
  const [value, setValue] = useState('');
  const [active, setActive] = useState(0);
  const typed = useRef({ text: '', at: 0 });

  // The hidden select is the source of truth: a form reset or a new option list shows here.
  useLayoutEffect(() => {
    const next = readOptions(native.current);
    setOptions((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    setValue(native.current?.value ?? '');
  });

  const selected = options.findIndex((option) => option.value === value);

  function show(): void {
    setActive(selected >= 0 ? selected : edge(options, 'first'));
    setOpen(true);
  }

  function pick(index: number): void {
    const option = options[index];
    if (option && native.current) {
      choose(native.current, option.value);
      setValue(option.value);
    }
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    const { key } = event;
    if (key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (open) pick(active);
      else show();
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (open) setActive(step(options, active, key === 'ArrowDown' ? 1 : -1));
      else show();
    } else if (open && (key === 'Home' || key === 'End')) {
      event.preventDefault();
      setActive(edge(options, key === 'Home' ? 'first' : 'last'));
    } else if (key.length === 1 && !event.metaKey && !event.ctrlKey) {
      const now = Date.now();
      typed.current = { text: now - typed.current.at > 700 ? key : typed.current.text + key, at: now };
      const found = findByPrefix(options, typed.current.text);
      if (found < 0) return;
      if (open) setActive(found);
      else pick(found);
    }
  }

  return (
    <div className={cn('relative w-full', className)}>
      <select ref={native} disabled={disabled} tabIndex={-1} aria-hidden="true" className="sr-only" {...props}>
        {children}
      </select>
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        disabled={disabled}
        onClick={(event) => {
          // Safari does not focus a clicked button; without focus, clicking away would not close.
          event.currentTarget.focus();
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setOpen(false);
          native.current?.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        }}
        className={cn(CONTROL_CLASSES, 'flex items-center justify-between gap-2 text-left')}
      >
        <span className="truncate">{options[selected]?.label || '—'}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-180')} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open ? <Listbox id={listId} options={options} active={active} selected={value} onHover={setActive} onPick={pick} /> : null}
    </div>
  );
});
