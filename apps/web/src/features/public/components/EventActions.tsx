import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { downloadIcs, toIcs } from '@/lib/calendar';
import { paths } from '@/lib/paths';
import type { PublicEventContextView } from '@/services/events.api';
import { notify } from '@/stores/feedback.store';

/** What a participant does once registered: keep the date and pass the event on. */
export function EventActions({ event }: { event: PublicEventContextView['event'] }): JSX.Element {
  const { t } = useI18n();
  const location = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const url = `${window.location.origin}${paths.publicEvent(event.slug)}`;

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

  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="outline"
        onClick={() =>
          downloadIcs(
            `${event.slug}.ics`,
            toIcs({ uid: event.slug, title: event.name, startsAt: event.startsAt, endsAt: event.endsAt, location, url }),
          )
        }
      >
        {t('site.event.addToCalendar')}
      </Button>
      <Button variant="outline" onClick={() => void share()}>{t('site.event.share')}</Button>
    </div>
  );
}
