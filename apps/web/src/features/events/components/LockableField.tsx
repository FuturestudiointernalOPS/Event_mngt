import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Field } from '@/components/ui/field';
import { CONTROL_CLASSES } from '@/components/ui/control-classes';
import { cn } from '@/lib/cn';

interface Props {
  id: string;
  label: string;
  value: string;
  /** The saved value: leaving the field without changing it locks it again. */
  original: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  required?: boolean;
  minLength?: number;
}

const PENCIL = 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4';
const CROSS = 'M6 6l12 12M18 6L6 18';

/** Greyed out until its pencil is pressed: nothing changes by accident. */
export function LockableField({ id, label, value, original, onChange, multiline, required, minLength }: Props): JSX.Element {
  const { t } = useI18n();
  const [unlocked, setUnlocked] = useState(false);
  const control = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  useEffect(() => {
    if (unlocked) control.current?.focus();
  }, [unlocked]);

  const lock = (): void => {
    setUnlocked(false);
    control.current?.blur();
  };
  const giveUp = (): void => {
    onChange(original);
    lock();
  };
  const action = unlocked ? t('event.stopEditing', { field: label }) : t('event.editField', { field: label });

  const shared = {
    id,
    ref: control,
    value,
    required,
    minLength,
    readOnly: !unlocked,
    // A locked field takes neither the cursor nor the keyboard.
    tabIndex: unlocked ? 0 : -1,
    onMouseDown: (event: { preventDefault: () => void }) => {
      if (!unlocked) event.preventDefault();
    },
    onBlur: () => {
      if (value === original) setUnlocked(false);
    },
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (unlocked && event.key === 'Escape') {
        event.preventDefault();
        giveUp();
      }
    },
    className: cn(CONTROL_CLASSES, 'pr-14', multiline && 'h-auto py-3 text-sm', !unlocked && 'cursor-default border-line bg-neutral-500/20 text-muted focus:border-line focus:ring-0'),
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };

  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        {multiline ? <textarea rows={4} {...shared} /> : <input {...shared} />}
        <button
          type="button"
          aria-label={action}
          title={action}
          // Keeps the field focused until the click is handled.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => (unlocked ? giveUp() : setUnlocked(true))}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-brand-text hover:bg-neutral-500/30"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={unlocked ? CROSS : PENCIL} />
          </svg>
        </button>
      </div>
    </Field>
  );
}
