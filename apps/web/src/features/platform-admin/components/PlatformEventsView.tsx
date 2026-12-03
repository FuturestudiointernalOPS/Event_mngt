import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { platformApi } from '@/services/platform.api';
import { PlatformEventRow } from './PlatformEventRow';

/** Every event of every organisation, whatever its status, one page at a time. */
export function PlatformEventsView(): JSX.Element {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['platform', 'events', page],
    queryFn: () => platformApi.events(page),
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
  const { items, total, pageSize } = query.data;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <EmptyState title={t('plat.events.empty')} />
      ) : (
        <ul className="divide-y divide-line rounded-card border border-line bg-brand-surface px-5 py-1 shadow-[var(--shadow-card)]">
          {items.map((event) => <PlatformEventRow key={event.id} event={event} />)}
        </ul>
      )}
      {pages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('plat.audit.prev')}</Button>
          <span className="tnum">{page} / {pages}</span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('plat.audit.next')}</Button>
        </div>
      ) : null}
    </div>
  );
}
