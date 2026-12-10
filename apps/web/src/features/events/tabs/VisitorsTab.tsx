import { useQuery } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { MoreList } from '@/components/ui/MoreList';
import { Pill, Section } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { visitsApi } from '@/services/visits.api';
import { timeAgo } from '@/features/workspace/components/dashboard-format';
import type { EventOutletContext } from '../pages/EventLayout';

const REFRESH_MS = 10_000;

/** Who has just been on the event's public pages, newest first. */
export default function VisitorsTab(): JSX.Element {
  const { slug, eventId } = useOutletContext<EventOutletContext>();
  const { t, locale } = useI18n();
  const query = useQuery({
    queryKey: ['visits', slug, eventId],
    queryFn: () => visitsApi.list(slug, eventId),
    refetchInterval: REFRESH_MS,
  });

  if (query.isLoading) return <LoadingState label={t('common.loading')} />;
  if (!query.data) {
    return <ErrorState title={t('common.error')} message={errorMessage(query.error, t('common.error'))} onRetry={() => void query.refetch()} retryLabel={t('common.retry')} />;
  }
  const { total, activeNow, visitors } = query.data;

  return (
    <Section title={t('visitors.title')}>
      <p className="mb-3 text-sm text-muted">{t('visitors.hint')}</p>
      <p className="mb-4 flex flex-wrap gap-2">
        <Pill>{t('visitors.total')} : {total}</Pill>
        <Pill tone={activeNow > 0 ? 'success' : undefined}>{t('visitors.now')} : {activeNow}</Pill>
      </p>
      {visitors.length === 0 ? (
        <EmptyState title={t('visitors.empty')} />
      ) : (
        <MoreList className="divide-y divide-line" step={10}>
          {visitors.map((visitor) => (
            <li key={visitor.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <p className={visitor.name ? 'text-sm font-semibold text-brand-text' : 'text-sm text-muted'}>
                  {visitor.name ?? t('visitors.anonymous')}
                </p>
                <p className="text-xs text-muted">
                  {t(`visitors.page.${visitor.page}`)} · {t('visitors.views', { n: visitor.visits })}
                </p>
              </div>
              <time dateTime={visitor.lastSeenAt} className="text-xs text-muted">
                {timeAgo(visitor.lastSeenAt, locale, t('dash.time.now'))}
              </time>
            </li>
          ))}
        </MoreList>
      )}
    </Section>
  );
}
