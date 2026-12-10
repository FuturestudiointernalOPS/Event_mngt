import { cn } from '@/lib/cn';

/** The turning wheel: something is on its way. The words around it say what. */
export function Spinner({ className }: { className?: string }): JSX.Element {
  return (
    <span
      aria-hidden="true"
      data-testid="spinner"
      className={cn('inline-block h-10 w-10 animate-spin rounded-full border-4 border-primary-soft border-t-brand-primary', className)}
    />
  );
}
