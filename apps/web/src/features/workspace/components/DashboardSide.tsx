import { paths } from '@/lib/paths';
import { MoreList } from '@/components/ui/MoreList';
import type { OrganizationReport } from '@event-platform/shared';
import { TextLink } from '@/components/ui/button';
import { useI18n } from '@/app/providers/I18nProvider';
import { initials, timeAgo } from './dashboard-format';
import { Pill, toneForStatus } from '@/components/ui/section';
import { useStatusLabel } from '@/lib/status';

const CARD = 'rounded-card bg-brand-surface p-5 shadow-sm';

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
        <MoreList className="mt-4 divide-y divide-line">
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
        </MoreList>
      )}
      <TextLink to={paths.events(slug)} className="mt-2 block text-center text-sm">
        {t('dash.recent.all', { n: report.totals.registrations.total })}
      </TextLink>
    </div>
  );
}
