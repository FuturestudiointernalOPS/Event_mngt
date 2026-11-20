import type { OrganizationReport } from '@event-platform/shared';
import { Link } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { useBranding } from '@/components/branding/ThemeProvider';
import { initials, percent, seatsTaken, timeAgo } from './dashboard-format';
import { readableTextOn } from '@/components/branding/ThemeProvider';
import { Pill, toneForStatus } from '@/components/ui/section';
import { useStatusLabel } from '@/lib/status';

const CARD = 'rounded-xl bg-brand-surface p-5 shadow-sm';

export function CapacityAlert({ report, slug }: { report: OrganizationReport; slug: string }): JSX.Element {
  const { t } = useI18n();
  const hot = report.events
    .filter((event) => event.capacity !== null && event.capacity > 0)
    .map((event) => ({ event, pct: percent(seatsTaken(event), event.capacity ?? 1) }))
    .filter((entry) => entry.pct >= 90)
    .sort((a, b) => b.pct - a.pct)[0];

  return (
    <div className={CARD}>
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-brand-text">{t('dash.alert.title')}</h3>
        <span className="rounded bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-brand-link">
          {t('dash.alert.live')}
        </span>
      </div>
      {hot ? (
        <div className="mt-3 rounded-lg bg-accent-soft p-3">
          <p className="text-sm font-semibold text-brand-text">
            {t('dash.alert.item', { event: hot.event.name, pct: Math.round(hot.pct) })}
          </p>
          <p className="mt-1 text-xs text-muted">
            {t('dash.alert.body', { taken: seatsTaken(hot.event), cap: hot.event.capacity ?? 0 })}
          </p>
          <Link to={`/workspace/${slug}/events/${hot.event.id}/registration`} className="mt-2 inline-block text-xs font-semibold text-accent-strong hover:underline">
            {t('dash.alert.adjust')} ↗
          </Link>
        </div>
      ) : (
        <div className="mt-3 rounded-lg bg-success-soft p-3">
          <p className="text-sm font-semibold text-success">{t('dash.alert.none')}</p>
          <p className="mt-1 text-xs text-muted">{t('dash.alert.noneBody')}</p>
        </div>
      )}
    </div>
  );
}

const AVATARS = ['bg-primary-deep text-white', 'bg-accent-strong text-white', 'bg-brand-primary text-white', 'bg-brand-secondary text-white'];

export function LatestRegistrations({ report, slug }: { report: OrganizationReport; slug: string }): JSX.Element {
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-semibold text-brand-text">
          <span className="h-2 w-2 rounded-full bg-success" />
          {t('dash.recent.title')}
        </h3>
        <span className="text-xs text-muted">{t('dash.recent.live')}</span>
      </div>
      {report.recentRegistrations.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t('dash.recent.none')}</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {report.recentRegistrations.map((row, index) => (
            <li key={row.id} className="flex items-center gap-3 py-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${AVATARS[index % AVATARS.length]}`}>
                {initials(row.displayName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-brand-text">{row.displayName}</p>
                <p className="truncate text-xs text-muted">
                  {[row.categoryName, row.organizationName ?? row.eventName].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <Pill tone={toneForStatus(row.status)}>{statusLabel(row.status)}</Pill>
                <span className="text-[11px] text-muted">{timeAgo(row.createdAt, locale, t('dash.time.now'))}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Link to={`/workspace/${slug}/events`} className="mt-2 block text-center text-sm font-medium text-brand-link hover:underline">
        {t('dash.recent.all', { n: report.totals.registrations.total })}
      </Link>
    </div>
  );
}

export function BrandCard({ slug }: { slug: string }): JSX.Element {
  const { t } = useI18n();
  const branding = useBranding()?.branding;
  const swatches = [
    branding?.primaryColor,
    branding?.secondaryColor,
    branding?.accentColor,
  ].filter((value): value is string => Boolean(value));
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-brand-text">{t('dash.brand.title')}</h3>
        <span className="rounded bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
          {t('dash.brand.synced')}
        </span>
      </div>
      <div className="mt-3 rounded-lg bg-surface-container-low p-3">
        <div className="flex flex-wrap gap-1.5">
          {swatches.map((hex) => (
            <span key={hex} className="tnum rounded px-2 py-1 font-mono text-[10px] font-semibold text-white ring-1 ring-black/10" style={{ background: hex, color: readableTextOn(hex) }}>
              {hex.toUpperCase()}
            </span>
          ))}
        </div>
        <p className="mt-3 flex items-end justify-between gap-2 text-xs text-muted">
          <span>{t('dash.brand.hint')}</span>
          <Link to={`/workspace/${slug}/settings/branding`} className="shrink-0 font-semibold text-accent-strong hover:underline">
            {t('dash.brand.customise')}
          </Link>
        </p>
      </div>
    </div>
  );
}
