import { Link } from 'react-router-dom';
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
  to,
  onClick,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  /** Makes the whole card a link to the page behind the number. */
  to?: string;
  /** Or a button, when the detail is further down the same page. */
  onClick?: () => void;
}): JSX.Element {
  const card = 'group block w-full rounded-card border border-line bg-brand-surface p-5 text-left shadow-[var(--shadow-card)] transition hover:shadow-[var(--shadow-pop)]';
  const pressable = `${card} cursor-pointer hover:border-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60`;
  const content = (
    <>
      <span className="flex flex-col-reverse items-start gap-3">
        <span className="text-sm font-semibold text-muted">{label}</span>
        {icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-brand-link transition group-hover:scale-105">
            {icon}
          </span>
        ) : null}
      </span>
      <span className="tnum mt-3 block text-3xl font-bold tracking-tight text-brand-text">{value}</span>
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </>
  );
  if (to) return <Link to={to} className={pressable}>{content}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={pressable}>{content}</button>;
  return <div className={card}>{content}</div>;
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
        'inline-flex min-h-6 items-center rounded-full px-3 py-0.5 text-xs font-semibold',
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
