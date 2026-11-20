import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router-dom';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import type { WorkspaceOutletContext } from '@/components/layout/WorkspaceShell';
import { useI18n } from '@/app/providers/I18nProvider';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { useSessionStore } from '@/stores/session.store';
import { staffOpsApi } from '@/services/staff-ops.api';
import { DashboardEventCard } from '../components/DashboardEventCard';
import { DashboardKpis } from '../components/DashboardKpis';
import { BrandCard, CapacityAlert, LatestRegistrations } from '../components/DashboardSide';
import { firstName } from '../components/dashboard-format';

/**
 * Organisation dashboard, laid out like the Stitch design: welcome banner, five headline
 * indicators, the events with their gauges, and a side rail of alerts and latest sign-ups.
 */
export default function WorkspaceDashboardPage(): JSX.Element {
  const { t } = useI18n();
  const { context, can } = useOutletContext<WorkspaceOutletContext>();
  const user = useSessionStore((state) => state.user);
  const slug = context.organization.slug;
  const report = useQuery({
    queryKey: ['organization-report', slug],
    queryFn: () => staffOpsApi.overview(slug),
    retry: false,
  });

  const events = report.data?.events.filter((event) => event.parentEventId === null) ?? [];

  return (
    <div className="flex flex-col gap-8">
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary-deep via-brand-primary to-primary-deep p-8 text-white shadow-md">
        <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-brand-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-40 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-xl flex-col gap-1">
            <div className="mb-2 inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand-accent" />
              <span className="text-[11px] font-semibold text-white/90">{context.organization.name}</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight">
              {t('dash.hello', { name: firstName(user?.displayName, context.organization.name) })} 👋
            </h1>
            <p className="text-base leading-relaxed text-white/75">
              {t('dash.subtitle', { org: context.organization.name, count: events.length })}
            </p>
          </div>
          {can(CAPABILITY_KEYS.eventsCreate) ? (
            <Link
              to={`/workspace/${slug}/events/new`}
              className="flex h-10 items-center gap-2 rounded-lg bg-brand-accent px-5 text-sm font-semibold text-on-accent shadow-md transition hover:brightness-95"
            >
              ＋ {t('dash.create')}
            </Link>
          ) : null}
        </div>
      </div>

      {report.isLoading ? <LoadingState label={t('common.loading')} /> : null}

      {report.data ? (
        <>
          <DashboardKpis report={report.data} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-brand-text">{t('dash.events.title')}</h2>
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-brand-link">
                    {t('dash.events.total', { n: events.length })}
                  </span>
                </div>
                <Link to={`/workspace/${slug}/events`} className="rounded px-3 py-1.5 text-[13px] font-medium text-accent-strong hover:bg-surface-container">
                  {t('dash.events.all')} →
                </Link>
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
              <CapacityAlert report={report.data} slug={slug} />
              <LatestRegistrations report={report.data} slug={slug} />
              <BrandCard slug={slug} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
