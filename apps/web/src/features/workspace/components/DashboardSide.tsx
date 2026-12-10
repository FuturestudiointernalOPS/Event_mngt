import { paths } from '@/lib/paths';
import { MoreList } from '@/components/ui/MoreList';
import type { OrganizationReport } from '@event-platform/shared';
import { Link } from 'react-router-dom';
import { TextLink } from '@/components/ui/button';
import { useI18n } from '@/app/providers/I18nProvider';
import { initials, registrationsTarget, timeAgo } from './dashboard-format';

const CARD = 'rounded-card bg-brand-surface p-5 shadow-sm';

const AVATARS = ['bg-primary-deep text-white', 'bg-accent-strong text-white', 'bg-brand-primary text-white', 'bg-brand-secondary text-white'];

export function LatestRegistrations({ report, slug }: { report: OrganizationReport; slug: string }): JSX.Element {
  const { t, locale } = useI18n();
  const slugs = new Map(report.events.map((event) => [event.id, event.slug]));
  const all = registrationsTarget(report, slug);
  /** A row opens the list its person is on. */
  const listOf = (eventId: string): string => {
    const event = slugs.get(eventId);
    return event ? paths.eventRegistrations(slug, event) : paths.events(slug);
  };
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
            <li key={row.id}>
              <Link to={listOf(row.eventId)} className="flex items-center gap-3 rounded-brand py-3 transition hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50">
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
                <span className="text-[11px] text-muted">{timeAgo(row.createdAt, locale, t('dash.time.now'))}</span>
              </div>
              </Link>
            </li>
          ))}
        </MoreList>
      )}
      <TextLink to={all} className="mt-2 block text-center text-sm">
        {all === paths.events(slug) ? t('dash.recent.byEvent') : t('dash.recent.all', { n: report.totals.registrations.total })}
      </TextLink>
    </div>
  );
}
