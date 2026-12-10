import { paths } from '@/lib/paths';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { Button, LinkButton } from '@/components/ui/button';
import { Pill } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { formatDateRange } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { publicApi } from '@/services/public.api';
import { PublicLayout } from '../components/PublicLayout';

const PAGE_SIZE = 20;

/**
 * One place to register for any upcoming activity. Whether each one accepts registrations
 * is asked to its own public form route, the same one the registration page relies on.
 */
export default function SignUpPage(): JSX.Element {
  const { t, locale } = useI18n();
  const [page, setPage] = useState(1);
  const catalog = useQuery({
    queryKey: ['public-catalog', 'signup', page],
    queryFn: () => publicApi.catalog({ search: '', format: '', page, pageSize: PAGE_SIZE }),
  });
  const items = catalog.data?.items ?? [];
  const forms = useQueries({
    queries: items.map((item) => ({
      queryKey: ['registration-form', item.slug],
      queryFn: () => publicApi.form(item.slug),
      retry: false,
    })),
  });
  const pages = catalog.data ? Math.max(1, Math.ceil(catalog.data.total / PAGE_SIZE)) : 1;

  return (
    <ThemeProvider value={null}>
      <PublicLayout>
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 md:px-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-brand-text">{t('signup.heading')}</h1>
            <p className="mt-2 text-muted">{t('signup.lead')}</p>
          </div>

          {catalog.isLoading ? <LoadingState label={t('common.loading')} /> : null}
          {catalog.isError ? (
            <ErrorState title={t('common.error')} message={errorMessage(catalog.error, t('common.error'))} onRetry={() => void catalog.refetch()} retryLabel={t('common.retry')} />
          ) : null}
          {catalog.data && items.length === 0 ? <EmptyState title={t('signup.empty')} /> : null}

          <ul className="space-y-3">
            {items.map((item, index) => {
              const form = forms[index];
              const open = form?.data?.window.isOpen === true;
              return (
                <li key={item.slug} className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-brand-surface p-5 shadow-[var(--shadow-card)]">
                  <div className="min-w-0 flex-[1_1_18rem]">
                    <h2 className="text-lg font-semibold text-brand-text">{item.name}</h2>
                    <p className="text-sm text-muted">{[item.organizationName, item.venueName].filter(Boolean).join(' · ')}</p>
                    <p className="tnum text-sm">{formatDateRange(item.startsAt, item.endsAt, item.timeZone, locale)}</p>
                  </div>
                  {form?.isLoading ? null : <Pill tone={open ? 'success' : 'warning'}>{open ? t('signup.open') : t('signup.unavailable')}</Pill>}
                  <div className="flex flex-wrap gap-2">
                    <LinkButton to={paths.publicEvent(item.slug)} variant="outline" size="sm">{t('signup.details')}</LinkButton>
                    {open ? <LinkButton to={paths.publicRegistration(item.slug)} size="sm">{t('signup.register')}</LinkButton> : null}
                  </div>
                </li>
              );
            })}
          </ul>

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
