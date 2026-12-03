import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button, LinkButton } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { formatDateRange } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { paths } from '@/lib/paths';
import { queryKeys } from '@/lib/query-keys';
import { eventsApi } from '@/services/events.api';

/** All a check-in agent sees: the events they work at, each with its scanner. */
export function StaffHomePage({ slug, organization, onSignOut }: { slug: string; organization: string; onSignOut: () => void }): JSX.Element {
  const { t, locale } = useI18n();
  const events = useQuery({ queryKey: [...queryKeys.events(slug), 'staff'], queryFn: () => eventsApi.list(slug, {}) });

  return (
    <div className="min-h-screen bg-brand-background">
      <div className="flex items-center justify-end gap-2 px-4 pt-4">
        <LanguageSwitcher />
        <ThemeToggle />
        <Button variant="ghost" size="sm" onClick={onSignOut}>{t('nav.signOut')}</Button>
      </div>
      <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
        <div>
          <p className="text-sm text-muted">{organization}</p>
          <h1 className="text-3xl font-bold tracking-tight text-brand-text">{t('staff.homeTitle')}</h1>
        </div>
        {events.isLoading ? <LoadingState label={t('common.loading')} /> : null}
        {events.isError ? (
          <ErrorState message={errorMessage(events.error, t('common.error'))} onRetry={() => void events.refetch()} retryLabel={t('common.retry')} />
        ) : null}
        {events.data?.items.length === 0 ? <EmptyState title={t('staff.homeEmpty')} /> : null}
        <ul className="space-y-3">
          {events.data?.items.map((event) => (
            <li key={event.id} className="space-y-3 rounded-card border border-line bg-brand-surface p-4">
              <div>
                <p className="font-semibold text-brand-text">{event.name}</p>
                <p className="tnum text-sm text-muted">{formatDateRange(event.startsAt, event.endsAt, event.timeZone, locale)}</p>
              </div>
              <LinkButton to={paths.scanner(slug, event.slug)} className="w-full">{t('checkin.openScanner')}</LinkButton>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
