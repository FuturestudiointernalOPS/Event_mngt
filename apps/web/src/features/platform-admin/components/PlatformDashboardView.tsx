import { MoreList } from '@/components/ui/MoreList';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/app/providers/I18nProvider';
import { NavIcon } from '@/components/layout/nav-icons';
import { LinkButton } from '@/components/ui/button';
import { Section, Stat } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { paths } from '@/lib/paths';
import { useStatusLabel } from '@/lib/status';
import { platformApi } from '@/services/platform.api';
import { PlatformEventRow } from './PlatformEventRow';

/** "Published 8 · Draft 2": every status that has at least one item. */
function breakdown(counts: Record<string, number>, label: (status: string) => string): string {
  const parts = Object.entries(counts).filter(([, n]) => n > 0).map(([status, n]) => `${label(status)} ${n}`);
  return parts.length > 0 ? parts.join(' · ') : '—';
}

const when = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/** Brings a list of this page into view, for a number that has no page of its own. */
function show(id: string): void {
  const section = document.getElementById(id);
  section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  section?.focus({ preventScroll: true });
}

const TARGET = 'scroll-mt-4 rounded-card focus:outline-none focus:ring-2 focus:ring-brand-primary/60';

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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-6">
        <Stat label={t('plat.stat.orgs')} value={d.totals.organizations.total} hint={`${d.totals.organizations.active} ${t('plat.stat.active').toLowerCase()} · ${d.totals.organizations.suspended} ${t('plat.stat.suspended').toLowerCase()}`} icon={<NavIcon name="access" />} to={paths.platformOrganizations} />
        <Stat label={t('plat.d.members')} value={d.totals.members} to={paths.platformUsers} icon={<NavIcon name="team" />} />
        <Stat label={t('plat.stat.events')} to={paths.platformEvents} value={d.totals.events.total} hint={breakdown(d.totals.events.byStatus, statusLabel)} icon={<NavIcon name="events" />} />
        <Stat label={t('plat.stat.regs')} onClick={() => show('plat-registrations')} value={d.totals.registrations.total.toLocaleString()} icon={<NavIcon name="dashboard" />} />
        <Stat label={t('plat.d.participants')} onClick={() => show('plat-registrations')} value={d.totals.participants.toLocaleString()} icon={<NavIcon name="team" />} />
        <Stat label={t('plat.d.checkedin')} onClick={() => show('plat-events')} value={d.totals.checkedIn.toLocaleString()} icon={<NavIcon name="access" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div id="plat-events" tabIndex={-1} className={TARGET}>
          <Section title={t('plat.d.live')} actions={<LinkButton size="sm" variant="secondary" to={paths.platformEvents}>{t('plat.d.showAll')}</LinkButton>}>
            {d.liveEvents.length === 0 ? <EmptyState title={t('plat.d.liveEmpty')} /> : (
              <MoreList className="divide-y divide-line">
                {d.liveEvents.map((event) => <PlatformEventRow key={event.id} event={event} />)}
              </MoreList>
            )}
          </Section>
        </div>

        <div id="plat-registrations" tabIndex={-1} className={TARGET}>
          <Section title={t('plat.d.recent')}>
            {d.recentRegistrations.length === 0 ? <EmptyState title={t('plat.d.recentEmpty')} /> : (
              <MoreList className="divide-y divide-line">
                {d.recentRegistrations.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-brand-text">{row.displayName}</p>
                      <p className="truncate text-xs text-muted">{row.eventName} · {row.organizationName}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="tnum text-[11px] text-muted">{when(row.createdAt, locale)}</span>
                    </div>
                  </li>
                ))}
              </MoreList>
            )}
          </Section>
        </div>

        <Section title={t('plat.d.top')}>
          <MoreList className="divide-y divide-line">
            {d.topOrganizations.map((org) => (
              <li key={org.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-brand-text">{org.name}</p>
                  <p className="font-mono text-xs text-muted">{org.slug}</p>
                </div>
                <div className="tnum flex items-center gap-4 text-sm">
                  <span>{org.events} <span className="text-xs text-muted">{t('plat.stat.events').toLowerCase()}</span></span>
                  <span className="font-semibold">{org.registrations.toLocaleString()} <span className="text-xs font-normal text-muted">{t('plat.d.regsLabel')}</span></span>
                </div>
              </li>
            ))}
          </MoreList>
        </Section>

        <Section title={t('plat.d.activity')}>
          {d.recentActivity.length === 0 ? <EmptyState title={t('plat.d.activityEmpty')} /> : (
            <MoreList className="divide-y divide-line">
              {d.recentActivity.map((entry) => (
                <li key={entry.id} className="py-3">
                  <p className="font-mono text-xs text-brand-text">{entry.action}</p>
                  <p className="tnum text-xs text-muted">
                    {entry.organizationName ?? t('plat.platformSystem')} · {entry.actorEmail ?? '—'} · {when(entry.createdAt, locale)}
                  </p>
                </li>
              ))}
            </MoreList>
          )}
        </Section>
      </div>
    </div>
  );
}
