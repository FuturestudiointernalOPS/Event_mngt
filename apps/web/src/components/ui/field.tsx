import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const CONTROL_CLASSES =
  'h-10 w-full rounded-card border border-line bg-brand-surface px-3 text-sm text-brand-text ' +
  'placeholder:text-muted/70 hover:border-line-strong focus:border-brand-primary ' +
  'focus:outline-none focus:ring-1 focus:ring-brand-accent ' +
  'disabled:cursor-not-allowed disabled:bg-brand-background disabled:text-muted';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(CONTROL_CLASSES, className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(CONTROL_CLASSES, className)} {...props}>
        {children}
      </select>
    );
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
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-brand-text">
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
