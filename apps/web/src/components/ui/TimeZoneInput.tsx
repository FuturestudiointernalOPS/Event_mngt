import { forwardRef, useId, useImperativeHandle, useRef, useState, type InputHTMLAttributes } from 'react';
import { Input } from './field';
import { Listbox } from './Listbox';
import { edge, step, type ListOption } from './list-navigation';

const ZONES: string[] = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
const MAX_SUGGESTIONS = 8;

/** Zones containing the typed text, a space matching the underscore of "New_York". */
export function suggestZones(typed: string, zones: string[] = ZONES): ListOption[] {
  const needle = typed.trim().toLowerCase().replace(/\s+/g, '_');
  if (!needle) return [];
  return zones
    .filter((zone) => zone.toLowerCase().includes(needle) && zone.toLowerCase() !== needle)
    .slice(0, MAX_SUGGESTIONS)
    .map((zone) => ({ value: zone, label: zone, disabled: false }));
}

/** Time zone with suggestions: type a city and pick it, instead of knowing the exact name. */
export const TimeZoneInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TimeZoneInput({ onChange, onBlur, ...props }, ref) {
    const input = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => input.current as HTMLInputElement);
    const listId = useId();
    const [options, setOptions] = useState<ListOption[]>([]);
    const [active, setActive] = useState(0);
    const open = options.length > 0;

    function pick(index: number): void {
      const option = options[index];
      if (option && input.current) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input.current, option.value);
        input.current.dispatchEvent(new Event('input', { bubbles: true }));
      }
      setOptions([]);
    }

    return (
      <div className="relative">
        <Input
          ref={input}
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          {...props}
          onChange={(event) => {
            onChange?.(event);
            const next = suggestZones(event.target.value);
            setOptions(next);
            setActive(edge(next, 'first'));
          }}
          onBlur={(event) => {
            onBlur?.(event);
            setOptions([]);
          }}
          onKeyDown={(event) => {
            if (!open) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setActive(step(options, active, event.key === 'ArrowDown' ? 1 : -1));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              pick(active);
            } else if (event.key === 'Escape') {
              setOptions([]);
            }
          }}
        />
        {open ? <Listbox id={listId} options={options} active={active} selected="" onHover={setActive} onPick={pick} /> : null}
      </div>
    );
  },
);

/** The visitor's own zone, a better default than any fixed one. */
export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Porto-Novo';
}
