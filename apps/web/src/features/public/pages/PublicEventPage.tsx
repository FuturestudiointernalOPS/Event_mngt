import { paths } from '@/lib/paths';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { LinkButton, TextLink } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { queryKeys } from '@/lib/query-keys';
import { ApiRequestError } from '@/services/api-client';
import { eventsApi } from '@/services/events.api';
import { EventInfoCard } from '../components/EventInfoCard';
import { useRecordVisit } from '../use-record-visit';

/**
 * Public event page. Branding is resolved from the event context, so the page is
 * fully white-labelled without a separate build.
 */
export default function PublicEventPage(): JSX.Element {
  const { eventSlug = '' } = useParams<{ eventSlug: string }>();
  const { t } = useI18n();
  useRecordVisit(eventSlug, 'event');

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
      <div className="mx-auto max-w-lg space-y-4 p-8">
        <ErrorState
          title={t('notFound.title')}
          message={eventQuery.error instanceof ApiRequestError ? eventQuery.error.message : t('notFound.body')}
        />
        <LinkButton to={paths.catalog} variant="outline">{t('site.event.allEvents')}</LinkButton>
      </div>
    );
  }

  const { event, organization, branding } = eventQuery.data;

  return (
    <ThemeProvider value={{ organization, branding }}>
      <div className="min-h-screen bg-brand-background">
        <header className="border-b border-line bg-brand-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <BrandLogo />
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <TextLink to={paths.catalog}>{t('site.event.allEvents')}</TextLink>
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>
        </header>

        <section className="relative overflow-hidden bg-brand-primary text-on-primary">
          {event.bannerUrl ? (
            <img src={event.bannerUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          ) : null}
          <div className="relative mx-auto max-w-6xl space-y-3 px-4 py-16 sm:py-20">
            <p className="text-sm font-semibold">{t('public.organisedBy')} {organization.name}</p>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">{event.name}</h1>
          </div>
        </section>

        <main className="mx-auto flex max-w-6xl flex-col-reverse gap-8 lg:flex-row lg:items-start px-4 py-10">
          <div className="min-w-0 flex-1 space-y-8">
            {event.description ? (
              <section>
                <h2 className="text-2xl font-bold text-brand-text">{t('site.event.about')}</h2>
                <p className="mt-3 max-w-2xl whitespace-pre-line leading-relaxed text-brand-text">{event.description}</p>
              </section>
            ) : null}
            {event.visibility === 'PUBLIC' && event.showcaseEnabled ? (
              <LinkButton to={paths.publicShowcase(event.slug)} variant="outline">{t('showcase.public')}</LinkButton>
            ) : null}
          </div>
          <EventInfoCard event={event} />
        </main>
        <p className="mx-auto max-w-6xl px-4 pb-8 text-xs text-muted">{t('visitors.notice')}</p>
      </div>
    </ThemeProvider>
  );
}
