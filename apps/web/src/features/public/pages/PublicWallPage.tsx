import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { eventsApi } from '@/services/events.api';

const REFRESH_MS = 10_000;

function Tile({ label, value, hint }: { label: string; value: number; hint?: string }): JSX.Element {
  return (
    <div className="rounded-card border border-line bg-brand-surface p-8 shadow-[var(--shadow-card)]">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</p>
      <p className="tnum mt-4 text-6xl font-bold tracking-tight text-brand-text sm:text-7xl">
        {value.toLocaleString()}
      </p>
      {hint ? <p className="mt-2 text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

/**
 * The public data wall: aggregated live counts of an event, refreshed every few seconds, for a
 * screen at the venue. It shows no personal data.
 */
export default function PublicWallPage(): JSX.Element {
  const { eventSlug = '' } = useParams<{ eventSlug: string }>();
  const { t, locale } = useI18n();
  const wall = useQuery({
    queryKey: ['public-wall', eventSlug],
    queryFn: () => eventsApi.wall(eventSlug),
    refetchInterval: REFRESH_MS,
    retry: false,
  });

  if (wall.isLoading) return <LoadingState label={t('common.loading')} />;
  if (wall.isError || !wall.data) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <ErrorState title={t('notFound.title')} message={t('notFound.body')} />
      </div>
    );
  }

  const data = wall.data;
  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'medium' }).format(new Date(data.generatedAt));

  return (
    <div className="min-h-screen bg-brand-background px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-link">{t('wall.title')}</p>
            <h1 className="mt-1 text-4xl font-bold tracking-tight text-brand-text sm:text-5xl">{data.event.name}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
              <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
              {t('wall.live')}
            </span>
            <ThemeToggle />
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Tile label={t('wall.registrations')} value={data.registrations} />
          <Tile label={t('wall.checkedIn')} value={data.checkedIn} />
          <Tile label={t('wall.meetings')} value={data.meetings} />
          <Tile
            label={t('wall.introduced')}
            value={data.introductions.introduced}
            hint={`${data.introductions.requested} ${t('wall.requests')}`}
          />
          <Tile label={t('wall.outcomes')} value={data.outcomes} />
        </div>

        <p className="mt-8 text-xs text-muted">{t('wall.updated', { time })}</p>
      </div>
    </div>
  );
}
