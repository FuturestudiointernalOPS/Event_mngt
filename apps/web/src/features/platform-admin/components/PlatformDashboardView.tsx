import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { NavIcon } from '@/components/layout/nav-icons';
import { Pill, Section, Stat, toneForStatus } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { useStatusLabel } from '@/lib/status';
import { platformApi } from '@/services/platform.api';

/** "Approved 8 · Pending 2": every status that has at least one item. */
function breakdown(counts: Record<string, number>, label: (status: string) => string): string {
  const parts = Object.entries(counts).filter(([, n]) => n > 0).map(([status, n]) => `${label(status)} ${n}`);
  return parts.length > 0 ? parts.join(' · ') : '—';
}

const when = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/** One screen for everything happening across every organisation. */
export function PlatformDashboardView(): JSX.Element {
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  const query = useQuery({
    queryKey: ['platform', 'dashboard'],
    queryFn: platformApi.dashboard,
    refetchInterval: 30_000,
    retry: false,
  });

  if (query.isLoading) return <LoadingState label={t('common.loading')} />;
  if (query.isError || !query.data) {
    return (
      <ErrorState
        title={t('common.error')}
        message={errorMessage(query.error, t('common.error'))}
        onRetry={() => void query.refetch()}
        retryLabel={t('common.retry')}
      />
    );
  }
  const d = query.data;
  const regs = d.totals.registrations.byStatus;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-6">
        <Stat label={t('plat.stat.orgs')} value={d.totals.organizations.total} hint={`${d.totals.organizations.active} ${t('plat.stat.active').toLowerCase()} · ${d.totals.organizations.suspended} ${t('plat.stat.suspended').toLowerCase()}`} icon={<NavIcon name="access" />} />
        <Stat label={t('plat.d.members')} value={d.totals.members} icon={<NavIcon name="team" />} />
        <Stat label={t('plat.stat.events')} value={d.totals.events.total} hint={breakdown(d.totals.events.byStatus, statusLabel)} icon={<NavIcon name="events" />} />
        <Stat label={t('plat.stat.regs')} value={d.totals.registrations.total.toLocaleString()} hint={breakdown(regs, statusLabel)} icon={<NavIcon name="dashboard" />} />
        <Stat label={t('plat.d.participants')} value={d.totals.participants.toLocaleString()} icon={<NavIcon name="team" />} />
        <Stat label={t('plat.d.checkedin')} value={d.totals.checkedIn.toLocaleString()} icon={<NavIcon name="access" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('plat.d.live')}>
          {d.liveEvents.length === 0 ? <EmptyState title={t('plat.d.liveEmpty')} /> : (
            <ul className="divide-y divide-line">
              {d.liveEvents.map((event) => (
                <li key={event.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link to={`/workspace/${event.organizationSlug}/events/${event.id}`} className="font-semibold text-brand-text hover:text-brand-link hover:underline">{event.name}</Link>
                    <p className="tnum truncate text-xs text-muted">{event.organizationName} · {when(event.startsAt, locale)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tnum text-sm font-semibold">{event.registrations} <span className="text-xs font-normal text-muted">{t('plat.d.regsLabel')}</span></span>
                    <Pill tone={toneForStatus(event.status)}>{statusLabel(event.status)}</Pill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t('plat.d.recent')}>
          {d.recentRegistrations.length === 0 ? <EmptyState title={t('plat.d.recentEmpty')} /> : (
            <ul className="divide-y divide-line">
              {d.recentRegistrations.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-text">{row.displayName}</p>
                    <p className="truncate text-xs text-muted">{row.eventName} · {row.organizationName}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Pill tone={toneForStatus(row.status)}>{statusLabel(row.status)}</Pill>
                    <span className="tnum text-[11px] text-muted">{when(row.createdAt, locale)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t('plat.d.top')}>
          <ul className="divide-y divide-line">
            {d.topOrganizations.map((org) => (
              <li key={org.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-brand-text">{org.name}</p>
                  <p className="font-mono text-xs text-muted">{org.slug}</p>
                </div>
                <div className="tnum flex items-center gap-4 text-sm">
                  <span>{org.events} <span className="text-xs text-muted">{t('plat.stat.events').toLowerCase()}</span></span>
                  <span className="font-semibold">{org.registrations.toLocaleString()} <span className="text-xs font-normal text-muted">{t('plat.d.regsLabel')}</span></span>
                  <Link to={`/workspace/${org.slug}`} className="text-xs font-semibold text-brand-link hover:underline">{t('plat.access.open')}</Link>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title={t('plat.d.activity')}>
          {d.recentActivity.length === 0 ? <EmptyState title={t('plat.d.activityEmpty')} /> : (
            <ul className="divide-y divide-line">
              {d.recentActivity.map((entry) => (
                <li key={entry.id} className="py-3">
                  <p className="font-mono text-xs text-brand-text">{entry.action}</p>
                  <p className="tnum text-xs text-muted">
                    {entry.organizationName ?? t('plat.platformSystem')} · {entry.actorEmail ?? '—'} · {when(entry.createdAt, locale)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
