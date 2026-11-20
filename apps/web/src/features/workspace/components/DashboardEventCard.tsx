import type { OrganizationReportEvent } from '@event-platform/shared';
import { Link } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { useStatusLabel } from '@/lib/status';
import { percent, seatsTaken, shortDateRange } from './dashboard-format';

/** Statuses where the event is visible and usable: published, registration open or closed. */
const LIVE = new Set(['PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED']);
const ENDED = new Set(['COMPLETED', 'CANCELLED', 'ARCHIVED']);

const ACTION = 'flex h-9 items-center gap-1 rounded-lg px-3 text-[13px] font-medium transition-all';

/** One event of the dashboard: banner on the left, gauge and actions on the right. */
export function DashboardEventCard({
  event,
  slug,
}: {
  event: OrganizationReportEvent;
  slug: string;
}): JSX.Element {
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  const taken = seatsTaken(event);
  const cap = event.capacity;
  const pct = cap === null ? null : percent(taken, cap);
  const full = pct !== null && pct >= 100;
  const published = LIVE.has(event.status);
  const base = `/workspace/${slug}/events/${event.id}`;

  const badge = full
    ? { label: t('dash.status.full'), box: 'bg-accent-soft text-accent-strong', dot: 'bg-accent-strong' }
    : published
      ? { label: t('dash.status.published'), box: 'bg-success-soft text-success', dot: 'bg-success' }
      : ENDED.has(event.status)
        ? { label: statusLabel(event.status), box: 'bg-surface-container text-muted', dot: 'bg-line-strong' }
        : { label: t('dash.status.draft'), box: 'bg-surface-container text-muted', dot: 'bg-line-strong' };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-brand-surface shadow-sm transition-all hover:shadow-md sm:flex-row">
      <div className="relative h-48 shrink-0 overflow-hidden bg-primary-deep sm:h-auto sm:w-56">
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt="" className="h-full w-full object-cover opacity-85 transition-transform duration-500 hover:scale-105" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-brand-primary to-primary-deep">
            <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-brand-accent/30 blur-2xl" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary-deep/90 via-primary-deep/20 to-transparent" />
        <div className="absolute left-3 top-3">
          <span className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${badge.box}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
            {badge.label}
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1 text-xs text-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          <span className="truncate">{event.venueName ?? t('dash.events.noVenue')}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-6">
        <div className="flex flex-col gap-1">
          <Link to={base} className="text-lg font-semibold text-brand-text transition-colors hover:text-brand-link">
            {event.name}
          </Link>
          <p className="tnum flex items-center gap-1 text-xs text-muted">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand-link" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
            </svg>
            {shortDateRange(event.startsAt, event.endsAt, undefined, locale)}
          </p>

          <div className="mt-3 flex flex-col gap-1.5 rounded-lg bg-surface-container-low p-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="font-medium text-muted">
                {cap === null ? t('dash.events.registrations') : t('dash.events.registered')}
              </span>
              <span className="tnum text-brand-text">
                {cap === null
                  ? taken.toLocaleString()
                  : t('dash.events.participants', { taken: taken.toLocaleString(), cap: cap.toLocaleString(), pct: pct ?? 0 })}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
              <div
                className={`h-full rounded-full ${full ? 'bg-accent-strong' : 'bg-brand-primary'}`}
                style={{ width: `${cap === null ? Math.min(100, taken) : (pct ?? 0)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="tnum text-xs text-muted">
            {event.registrations.total.toLocaleString()} {t('dash.events.registrations').toLowerCase()}
          </span>
          <div className="flex items-center gap-2">
            {published ? (
              <Link to={`/staff/${slug}/${event.id}/check-in`} className={`${ACTION} bg-surface-container text-brand-text hover:bg-surface-container-high`}>
                {t('dash.events.scan')}
              </Link>
            ) : (
              <Link to={`${base}/modules`} className={`${ACTION} bg-surface-container-low text-muted hover:bg-surface-container hover:text-brand-text`}>
                {t('dash.events.configure')}
              </Link>
            )}
            <Link to={base} className={`${ACTION} bg-brand-primary px-4 text-on-primary shadow-sm hover:bg-primary-deep`}>
              {published ? t('dash.events.manage') : t('dash.events.edit')} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
