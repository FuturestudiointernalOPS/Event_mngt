import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import type { ListOption } from './list-navigation';

/** The drop-down panel in the site's own style, shared by the select and the suggestions. */
export function Listbox({
  id,
  options,
  active,
  selected,
  onHover,
  onPick,
}: {
  id: string;
  options: ListOption[];
  active: number;
  selected: string;
  onHover: (index: number) => void;
  onPick: (index: number) => void;
}): JSX.Element {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  return (
    <ul
      ref={list}
      id={id}
      role="listbox"
      className="absolute left-0 top-full z-40 mt-1.5 max-h-72 w-max min-w-full max-w-[min(24rem,90vw)] overflow-y-auto rounded-brand border border-line-strong bg-brand-surface p-1.5 text-base font-normal text-brand-text shadow-[var(--shadow-pop)]"
    >
      {options.map((option, index) => (
        <li
          key={`${option.value}-${index}`}
          id={`${id}-${index}`}
          role="option"
          aria-selected={option.value === selected}
          aria-disabled={option.disabled || undefined}
          // Keep the focus on the control: a mouse press must not close the list first.
          onMouseDown={(event) => event.preventDefault()}
          onMouseEnter={() => onHover(index)}
          onClick={(event) => {
            event.preventDefault();
            if (!option.disabled) onPick(index);
          }}
          className={cn(
            'flex min-h-10 cursor-pointer items-center justify-between gap-4 rounded-[calc(var(--brand-radius)*0.7)] px-3 py-2',
            index === active && 'bg-primary-soft text-brand-link',
            option.value === selected && 'font-semibold',
            option.disabled && 'cursor-not-allowed opacity-50',
          )}
        >
          <span>{option.label || '—'}</span>
          {option.value === selected ? <span aria-hidden="true">✓</span> : null}
        </li>
      ))}
    </ul>
  );
}
