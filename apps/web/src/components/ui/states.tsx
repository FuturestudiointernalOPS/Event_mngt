import type { ReactNode } from 'react';
import { Button } from './button';

/** Grey placeholders shaped like content; the label is still announced to screen readers. */
export function LoadingState({ label }: { label?: string }): JSX.Element {
  return (
    <div role="status" className="space-y-3 p-6">
      <span className="sr-only">{label ?? 'Loading…'}</span>
      {['w-1/3', 'w-full', 'w-5/6', 'w-2/3'].map((width) => (
        <div key={width} aria-hidden="true" className={`h-4 animate-pulse rounded-brand bg-primary-soft ${width}`} />
      ))}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({ title, message, onRetry, retryLabel }: ErrorStateProps): JSX.Element {
  return (
    <div role="alert" className="rounded-card border border-danger/30 bg-danger-soft p-6">
      <p className="font-semibold text-danger">{title ?? 'Something went wrong'}</p>
      <p className="mt-1 text-sm text-danger/90">{message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          {retryLabel ?? 'Try again'}
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}): JSX.Element {
  return (
    <div className="rounded-card border border-dashed border-line-strong bg-brand-surface p-10 text-center">
      <p className="font-medium text-brand-text">{title}</p>
      {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function PageFallback(): JSX.Element {
  return <LoadingState />;
}

/**
 * Shown when the signed-in member lacks the capability a screen needs. The API would
 * refuse the data anyway; this avoids rendering a broken shell first.
 */
export function ForbiddenState({
  title = 'Not available',
  message = 'Your role does not include this capability. Ask a workspace administrator.',
}: {
  title?: string;
  message?: string;
}): JSX.Element {
  return (
    <div
      role="alert"
      className="rounded-brand border border-warning/30 bg-warning-soft p-6 text-warning-text"
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">{message}</p>
    </div>
  );
}
