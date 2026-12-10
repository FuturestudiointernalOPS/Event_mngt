import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './button';
import { Spinner } from './Spinner';

/**
 * A turning wheel in the middle of the screen while content arrives; the label is announced
 * to screen readers. Drawn on the body, so no animated or scrolled parent can move it.
 */
export function LoadingState({ label }: { label?: string }): JSX.Element {
  return createPortal(
    <div role="status" className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
      <span className="sr-only">{label ?? 'Loading…'}</span>
      <Spinner />
    </div>,
    document.body,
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
