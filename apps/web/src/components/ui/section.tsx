import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Page title block: heading, optional subtitle and right-aligned actions. */
export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-brand-text">{title}</h1>
          {badge}
        </div>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** A titled white panel: the repeated building block of the staff screens. */
export function Section({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}): JSX.Element {
  return (
    <section className="rounded-card border border-line bg-brand-surface shadow-[var(--shadow-card)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
        <h2 className="text-base font-semibold text-brand-text">{title}</h2>
        {actions}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
}): JSX.Element {
  return (
    <div className="group rounded-card border border-line bg-brand-surface p-5 shadow-[var(--shadow-card)] transition hover:shadow-[var(--shadow-pop)]">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 break-words text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
        {icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-brand-link transition group-hover:scale-105">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="tnum mt-3 text-3xl font-bold tracking-tight text-brand-text">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export type PillTone = 'neutral' | 'brand' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

const TONES: Record<PillTone, string> = {
  neutral: 'border border-line bg-brand-background text-muted',
  brand: 'bg-primary-soft text-brand-link',
  accent: 'bg-accent-soft text-accent-strong',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning-text',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

/** Status chip. Tone is chosen from the status code when the caller does not pass one. */
export function Pill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: PillTone;
}): JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-md px-2 text-xs font-semibold',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Maps a raw status code to a chip tone so lists read at a glance. */
export function toneForStatus(status: string): PillTone {
  const s = status.toUpperCase();
  if (['PUBLISHED', 'CONFIRMED', 'APPROVED', 'ACCEPTED', 'CHECKED_IN', 'ACTIVE', 'SENT', 'INTRODUCED'].includes(s))
    return 'success';
  if (['PENDING', 'PENDING_APPROVAL', 'WAITLISTED', 'DRAFT_REVIEW', 'REQUESTED', 'ASSIGNED'].includes(s))
    return 'warning';
  if (['REJECTED', 'CANCELLED', 'DECLINED', 'SUSPENDED', 'ERASED', 'FAILED'].includes(s))
    return 'danger';
  if (['SCHEDULED', 'OPEN'].includes(s)) return 'info';
  return 'neutral';
}
