import type { ReactNode } from 'react';

/** A panel folded to its title; one click opens it. Native, so keyboard and search work. */
export function Collapsible({ title, description, aside, children }: { title: string; description?: string; aside?: ReactNode; children: ReactNode }): JSX.Element {
  return (
    <details className="group rounded-card border border-line bg-brand-surface">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-card px-5 py-3 hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50 [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-brand-text">{title}</span>
          {description ? <span className="mt-0.5 block text-xs text-muted">{description}</span> : null}
        </span>
        {aside ? <span className="tnum shrink-0 text-xs font-semibold text-muted">{aside}</span> : null}
      </summary>
      <div className="border-t border-line">{children}</div>
    </details>
  );
}
