import { paths } from '@/lib/paths';
import { APP_NAME } from '@/lib/app-name';
import { useQuery } from '@tanstack/react-query';
import { LinkButton } from '@/components/ui/button';
import { useOutletContext } from 'react-router-dom';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import type { WorkspaceOutletContext } from '@/components/layout/WorkspaceShell';
import { useI18n } from '@/app/providers/I18nProvider';
import { PageHeader } from '@/components/ui/section';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { staffOpsApi } from '@/services/staff-ops.api';
import { DashboardEventCard } from '../components/DashboardEventCard';
import { DashboardKpis } from '../components/DashboardKpis';
import { LatestRegistrations } from '../components/DashboardSide';

/**
 * Organisation dashboard, laid out like the Stitch design: welcome banner, five headline
 * indicators, the events with their gauges, and a side rail of alerts and latest sign-ups.
 */
export default function WorkspaceDashboardPage(): JSX.Element {
  const { t } = useI18n();
  const { context, can } = useOutletContext<WorkspaceOutletContext>();
  const slug = context.organization.slug;
  const report = useQuery({
    queryKey: ['organization-report', slug],
    queryFn: () => staffOpsApi.overview(slug),
    retry: false,
  });

  const events = report.data?.events.filter((event) => event.parentEventId === null) ?? [];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t('dash.hello', { name: APP_NAME })}
        subtitle={t('dash.subtitle', { org: context.organization.name, count: events.length })}
        actions={
          can(CAPABILITY_KEYS.eventsCreate) ? (
            <LinkButton to={paths.newEvent(slug)}>{t('dash.create')}</LinkButton>
          ) : null
        }
      />

      {report.isLoading ? <LoadingState label={t('common.loading')} /> : null}

      {report.data ? (
        <>
          <DashboardKpis report={report.data} slug={slug} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-brand-text">{t('dash.events.title')}</h2>
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-brand-link">
                    {t('dash.events.total', { n: events.length })}
                  </span>
                </div>
                <LinkButton size="sm" variant="ghost" to={paths.events(slug)}>
                  {t('dash.events.all')} →
                </LinkButton>
              </div>
              {events.length === 0 ? (
                <EmptyState title={t('events.empty')} />
              ) : (
                events.slice(0, 5).map((event) => (
                  <DashboardEventCard key={event.id} event={event} slug={slug} />
                ))
              )}
            </div>

            <div className="flex flex-col gap-6 lg:col-span-4">
              <LatestRegistrations report={report.data} slug={slug} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
