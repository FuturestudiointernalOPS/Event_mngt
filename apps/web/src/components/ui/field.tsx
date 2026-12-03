import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { CONTROL_CLASSES } from './control-classes';

import { DateInput } from './DateInput';

export { Select } from './Select';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    // Dates use the site's calendar instead of the operating system's.
    if (props.type === 'date' || props.type === 'datetime-local') {
      return <DateInput ref={ref} className={className} {...props} />;
    }
    return <input ref={ref} className={cn(CONTROL_CLASSES, className)} {...props} />;
  },
);

export interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

/**
 * Labelled field wrapper. Errors are announced with aria-live so screen readers
 * hear validation failures instead of relying on colour alone.
 */
export function Field({ label, htmlFor, error, hint, children }: FieldProps): JSX.Element {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-brand-text">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p role="alert" aria-live="polite" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
