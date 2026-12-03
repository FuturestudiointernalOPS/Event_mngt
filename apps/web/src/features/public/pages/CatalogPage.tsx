import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { eventFormatSchema, type EventFormat } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { publicApi } from '@/services/public.api';
import { CatalogCard } from '../components/CatalogCard';
import { PublicLayout } from '../components/PublicLayout';

const PAGE_SIZE = 12;

/** Upcoming public events of every organisation, with search and a format filter. */
export default function CatalogPage(): JSX.Element {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [format, setFormat] = useState<EventFormat | ''>('');
  const [page, setPage] = useState(1);
  const catalog = useQuery({
    queryKey: ['public-catalog', search, format, page],
    queryFn: () => publicApi.catalog({ search: search.trim(), format, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const pages = catalog.data ? Math.max(1, Math.ceil(catalog.data.total / PAGE_SIZE)) : 1;
  const filters: Array<{ value: EventFormat | ''; label: string }> = [
    { value: '', label: t('common.all') },
    ...eventFormatSchema.options.map((value) => ({ value, label: t(`ux.format.${value}`) })),
  ];

  return (
    <ThemeProvider value={null}>
      <PublicLayout>
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 md:px-6">
          <h1 className="text-4xl font-bold tracking-tight text-brand-text">{t('site.catalog.title')}</h1>
          <div role="search" className="flex flex-wrap items-end gap-3">
            <label className="flex min-w-0 flex-[1_1_18rem] flex-col gap-1.5 text-sm font-semibold">
              {t('site.catalog.search')}
              <Input
                type="search"
                value={search}
                placeholder={t('site.catalog.searchHint')}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </label>
            <div role="group" aria-label={t('site.catalog.format')} className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={format === filter.value}
                  onClick={() => { setFormat(filter.value); setPage(1); }}
                  className={cn(
                    'h-12 rounded-full border px-5 text-sm font-semibold transition-colors',
                    format === filter.value ? 'border-brand-text bg-brand-text text-brand-surface' : 'border-control bg-brand-surface text-brand-text',
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {catalog.isLoading ? <LoadingState label={t('common.loading')} /> : null}
          {catalog.isError ? (
            <ErrorState title={t('common.error')} message={errorMessage(catalog.error, t('common.error'))} onRetry={() => void catalog.refetch()} retryLabel={t('common.retry')} />
          ) : null}

          {catalog.data && catalog.data.items.length === 0 ? (
            <EmptyState
              title={t('site.catalog.emptyTitle')}
              description={t('site.catalog.emptyBody')}
              action={<Button variant="outline" onClick={() => { setSearch(''); setFormat(''); setPage(1); }}>{t('site.catalog.clear')}</Button>}
            />
          ) : null}

          {catalog.data && catalog.data.items.length > 0 ? (
            <>
              <p role="status" className="text-sm text-muted">{t('site.catalog.count', { n: catalog.data.total })}</p>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {catalog.data.items.map((item) => <CatalogCard key={item.slug} item={item} />)}
              </ul>
            </>
          ) : null}

          {pages > 1 ? (
            <div className="flex items-center justify-between">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('site.catalog.previous')}</Button>
              <span className="tnum text-sm">{page} / {pages}</span>
              <Button variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('site.catalog.next')}</Button>
            </div>
          ) : null}
        </div>
      </PublicLayout>
    </ThemeProvider>
  );
}
