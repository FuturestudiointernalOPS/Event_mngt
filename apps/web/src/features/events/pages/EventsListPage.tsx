import { paths } from '@/lib/paths';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { LinkButton } from '@/components/ui/button';
import { PageHeader, Pill, toneForStatus } from '@/components/ui/section';
import { cn } from '@/lib/cn';
import { formatDateRange } from '@/lib/date';
import { useStatusLabel } from '@/lib/status';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import type { WorkspaceOutletContext } from '@/components/layout/WorkspaceShell';
import { queryKeys } from '@/lib/query-keys';
import { ApiRequestError } from '@/services/api-client';
import { eventsApi } from '@/services/events.api';

export default function EventsListPage(): JSX.Element {
  const { slug = '' } = useParams<{ slug: string }>();
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  const { can } = useOutletContext<WorkspaceOutletContext>();
  const canCreate = can(CAPABILITY_KEYS.eventsCreate);

  const [status, setStatus] = useState('');
  const eventsQuery = useQuery({
    queryKey: [...queryKeys.events(slug), status],
    queryFn: () => eventsApi.list(slug, { status: status || undefined }),
    enabled: Boolean(slug),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('events.title')}
        actions={
          canCreate ? (
            <LinkButton to={paths.newEvent(slug)} >{t('events.new')}</LinkButton>
          ) : null
        }
      />

      <div role="group" aria-label={t('events.status')} className="flex flex-wrap gap-2">
        {['', 'PUBLISHED', 'REGISTRATION_OPEN', 'DRAFT', 'COMPLETED'].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
            className={cn('h-11 rounded-full border px-4 text-sm font-semibold', status === value ? 'border-brand-text bg-brand-text text-brand-surface' : 'border-control bg-brand-surface text-brand-text')}
          >
            {value ? statusLabel(value) : t('common.all')}
          </button>
        ))}
      </div>

      {eventsQuery.isLoading ? <LoadingState label={t('common.loading')} /> : null}

      {eventsQuery.isError ? (
        <ErrorState
          title={t('common.error')}
          message={
            eventsQuery.error instanceof ApiRequestError
              ? eventsQuery.error.message
              : t('common.error')
          }
          onRetry={() => void eventsQuery.refetch()}
          retryLabel={t('common.retry')}
        />
      ) : null}

      {eventsQuery.data && eventsQuery.data.items.length === 0 && status ? <EmptyState title={t('common.empty')} /> : null}

      {eventsQuery.data && eventsQuery.data.items.length === 0 && !status ? (
        <EmptyState
          title={t('events.empty')}
          action={
            canCreate ? (
              <LinkButton to={paths.newEvent(slug)} size="sm">{t('events.new')}</LinkButton>
            ) : undefined
          }
        />
      ) : null}

      {eventsQuery.data && eventsQuery.data.items.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {eventsQuery.data.items.map((event) => (
            <li key={event.id}>
              <Link
                to={paths.event(slug, event.slug)}
                className="group flex h-full flex-col rounded-card border border-line bg-brand-surface p-5 shadow-[var(--shadow-card)] transition hover:border-line-strong hover:shadow-[var(--shadow-pop)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold tracking-tight text-brand-text group-hover:text-brand-link">
                    {event.name}
                  </h2>
                  <Pill tone={toneForStatus(event.status)}>{statusLabel(event.status)}</Pill>
                </div>
                <p className="tnum mt-2 text-sm text-muted">
                  {formatDateRange(event.startsAt, event.endsAt, event.timeZone, locale)}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                  <span>{statusLabel(event.visibility)}</span>
                  <span className="font-medium text-brand-link">→</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
