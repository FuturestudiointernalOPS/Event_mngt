import { paths } from '@/lib/paths';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/app/providers/I18nProvider';
import { LinkButton } from '@/components/ui/button';
import { formatDateRange } from '@/lib/date';
import type { PublicEventContextView } from '@/services/events.api';
import { publicApi } from '@/services/public.api';

/** Dates, venue and registration, beside the event description. */
export function EventInfoCard({ event }: { event: PublicEventContextView['event'] }): JSX.Element {
  const { t, locale } = useI18n();
  const venue = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const form = useQuery({ queryKey: ['registration-form', event.slug], queryFn: () => publicApi.form(event.slug), retry: false });

  const rows = [
    { label: t('site.event.dates'), value: formatDateRange(event.startsAt, event.endsAt, event.timeZone, locale) },
    { label: t('site.event.venue'), value: venue },
  ].filter((row) => row.value);

  return (
    <aside className="shrink-0 lg:w-80 rounded-card border border-line bg-brand-surface shadow-[var(--shadow-pop)]">
      <dl className="space-y-4 border-b-2 border-dashed border-line-strong p-6">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-sm text-muted">{row.label}</dt>
            <dd className="tnum font-semibold text-brand-text">{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-3 p-6">
        {form.data?.window.isOpen ? (
          <LinkButton to={paths.publicRegistration(event.slug)} size="lg">{t('public.register')}</LinkButton>
        ) : form.isLoading ? null : (
          <p role="status" className="rounded-brand bg-warning-soft p-3 text-sm font-semibold text-warning-text">{t('reg.closed')}</p>
        )}
        <p className="text-sm text-muted">{t('site.event.noAccount')}</p>
      </div>
    </aside>
  );
}
