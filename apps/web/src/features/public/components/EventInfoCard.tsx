import { paths } from '@/lib/paths';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button, LinkButton } from '@/components/ui/button';
import { downloadIcs, toIcs } from '@/lib/calendar';
import { formatDateRange } from '@/lib/date';
import type { PublicEventContextView } from '@/services/events.api';
import { publicApi } from '@/services/public.api';
import { notify } from '@/stores/feedback.store';

/** Dates, venue and the actions of a visitor, beside the event description. */
export function EventInfoCard({ event }: { event: PublicEventContextView['event'] }): JSX.Element {
  const { t, locale } = useI18n();
  const venue = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const url = `${window.location.origin}${paths.publicEvent(event.slug)}`;
  const form = useQuery({ queryKey: ['registration-form', event.slug], queryFn: () => publicApi.form(event.slug), retry: false });

  async function share(): Promise<void> {
    try {
      if (navigator.share) {
        await navigator.share({ title: event.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      notify(t('site.event.linkCopied'));
    } catch {
      /* the visitor closed the share sheet: nothing to report */
    }
  }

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
        <Button
          variant="outline"
          onClick={() =>
            downloadIcs(
              `${event.slug}.ics`,
              toIcs({ uid: event.slug, title: event.name, startsAt: event.startsAt, endsAt: event.endsAt, location: venue, url }),
            )
          }
        >
          {t('site.event.addToCalendar')}
        </Button>
        <Button variant="outline" onClick={() => void share()}>{t('site.event.share')}</Button>
        <p className="text-sm text-muted">{t('site.event.noAccount')}</p>
      </div>
    </aside>
  );
}
