import { useQuery } from '@tanstack/react-query';
import { NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import type { WorkspaceOutletContext } from '@/components/layout/WorkspaceShell';
import type { EventDetail } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { PageHeader, Pill, toneForStatus } from '@/components/ui/section';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { formatDateRange } from '@/lib/date';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { useStatusLabel } from '@/lib/status';
import { eventsApi } from '@/services/events.api';

export interface EventOutletContext {
  slug: string;
  eventId: string;
  event: EventDetail;
  /** True when the signed-in member holds this capability in the workspace. */
  can: (capability: string) => boolean;
}

/** Shell of one event: title, status and a tab per enabled area of work. */
export default function EventLayout(): JSX.Element {
  const { slug = '', eventId = '' } = useParams<{ slug: string; eventId: string }>();
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  // Capabilities come from the workspace shell (`/me/capabilities`), the single source the
  // API itself enforces; the UI only hides what the API would refuse.
  const { can } = useOutletContext<WorkspaceOutletContext>();

  const eventQuery = useQuery({
    queryKey: queryKeys.event(slug, eventId),
    queryFn: () => eventsApi.detail(slug, eventId),
    retry: false,
  });

  if (eventQuery.isLoading) {
    return <LoadingState label={t('common.loading')} />;
  }
  if (eventQuery.isError || !eventQuery.data) {
    return (
      <ErrorState
        title={t('common.error')}
        message={errorMessage(eventQuery.error, t('common.error'))}
        onRetry={() => void eventQuery.refetch()}
        retryLabel={t('common.retry')}
      />
    );
  }

  const event = eventQuery.data;
  const has = (module: string): boolean => event.enabledModules.includes(module);
  const base = `/workspace/${slug}/events/${eventId}`;

  const tabs = [
    { to: base, label: t('event.tab.overview'), end: true, show: true },
    { to: `${base}/modules`, label: t('event.tab.modules'), show: true },
    { to: `${base}/registration`, label: t('event.tab.setup'), show: has('registration') },
    { to: `${base}/registrations`, label: t('event.tab.registrations'), show: has('registration') },
    { to: `${base}/showcase`, label: t('event.tab.showcase'), show: has('showcase') },
    { to: `${base}/networking`, label: t('event.tab.networking'), show: has('meetings') || has('introductions') },
    { to: `${base}/check-in`, label: t('event.tab.checkin'), show: has('checkin') },
    { to: `${base}/outcomes`, label: t('event.tab.outcomes'), show: can('outcomes.view') },
    { to: `${base}/reports`, label: t('event.tab.reports'), show: true },
  ].filter((tab) => tab.show);

  return (
    <div className="space-y-5">
      <PageHeader
        title={event.name}
        badge={<Pill tone={toneForStatus(event.status)}>{statusLabel(event.status)}</Pill>}
        subtitle={
          <span className="tnum">
            {formatDateRange(event.startsAt, event.endsAt, event.timeZone, locale)}
            {event.venueName ? ` · ${event.venueName}` : ''}
          </span>
        }
      />

      <nav aria-label={event.name} className="overflow-x-auto">
        <ul className="flex gap-1 border-b border-line">
          {tabs.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  cn(
                    'block whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition',
                    isActive
                      ? 'border-brand-primary font-semibold text-brand-text'
                      : 'border-transparent text-muted hover:border-line-strong hover:text-brand-text',
                  )
                }
              >
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <Outlet
        context={
          {
            slug,
            eventId,
            event,
            can,
          } satisfies EventOutletContext
        }
      />
    </div>
  );
}
