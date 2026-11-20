import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { formatDateRange } from '@/lib/date';
import { queryKeys } from '@/lib/query-keys';
import { ApiRequestError } from '@/services/api-client';
import { eventsApi } from '@/services/events.api';

/**
 * Public event page. Branding is resolved from the event context, so the page is
 * fully white-labelled without a separate build.
 */
export default function PublicEventPage(): JSX.Element {
  const { eventSlug = '' } = useParams<{ eventSlug: string }>();
  const { t, locale } = useI18n();

  const eventQuery = useQuery({
    queryKey: queryKeys.publicEvent(eventSlug),
    queryFn: () => eventsApi.publicContext(eventSlug),
    enabled: Boolean(eventSlug),
    retry: false,
  });

  if (eventQuery.isLoading) {
    return <LoadingState label={t('common.loading')} />;
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <ErrorState
          title={t('notFound.title')}
          message={
            eventQuery.error instanceof ApiRequestError
              ? eventQuery.error.message
              : t('notFound.body')
          }
        />
      </div>
    );
  }

  const { event, organization, branding } = eventQuery.data;

  return (
    <ThemeProvider value={{ organization, branding }}>
      <div className="min-h-screen bg-brand-background">
        <header className="border-b border-line bg-brand-surface">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <BrandLogo />
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link to="/login" className="text-sm font-medium text-brand-link hover:underline">
                {t('auth.signIn')}
              </Link>
            </div>
          </div>
        </header>

        <section className="relative overflow-hidden bg-gradient-to-br from-brand-primary to-primary-deep text-white">
          {event.bannerUrl ? (
            <img src={event.bannerUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
          ) : (
            <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-brand-accent/30 blur-3xl" />
          )}
          <div className="relative mx-auto max-w-5xl px-4 py-16 sm:py-24">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
              {t('public.organisedBy')} {organization.name}
            </p>
            <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{event.name}</h1>
            <p className="tnum mt-4 text-base text-white/85">
              {formatDateRange(event.startsAt, event.endsAt, event.timeZone, locale)}
            </p>
            {event.venueName ? (
              <p className="mt-1 text-base text-white/85">
                {event.venueName}
                {event.venueAddress ? ` — ${event.venueAddress}` : ''}
              </p>
            ) : null}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={`/e/${event.slug}/register`}>
                <Button size="lg" variant="accent">
                  {t('public.register')}
                </Button>
              </Link>
              {event.visibility === 'PUBLIC' ? (
                <Link to={`/e/${event.slug}/showcase`}>
                  <Button size="lg" variant="outline">{t('showcase.public')}</Button>
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        {event.description ? (
          <main className="mx-auto max-w-5xl px-4 py-10">
            <div className="rounded-card border border-line bg-brand-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
              <p className="whitespace-pre-line text-base leading-relaxed text-brand-text">
                {event.description}
              </p>
            </div>
          </main>
        ) : null}
      </div>
    </ThemeProvider>
  );
}
