import { copyText } from '@/lib/clipboard';
import { publicOrigin } from '@/lib/public-origin';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { downloadIcs, toIcs } from '@/lib/calendar';
import { paths } from '@/lib/paths';
import type { PublicEventContextView } from '@/services/events.api';
import { notify } from '@/stores/feedback.store';

/** What a participant does once registered: keep the date and pass the event on. */
interface Props {
  event: PublicEventContextView['event'];
  reference: string;
  /** Where an online event is joined: known only once registered. */
  meetingUrl?: string;
}

export function EventActions({ event, reference, meetingUrl }: Props): JSX.Element {
  const { t } = useI18n();
  const location = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const url = `${publicOrigin()}${paths.publicEvent(event.slug)}`;
  // Not every calendar shows the location field beside the notes: both say where to go.
  const description = [
    t('site.event.calendarNumber', { reference }),
    location ? t('site.event.calendarPlace', { place: location }) : '',
    meetingUrl ? t('site.event.calendarMeeting', { link: meetingUrl }) : '',
    url,
  ].filter(Boolean).join('\n');

  async function share(): Promise<void> {
    try {
      if (navigator.share) {
        await navigator.share({ title: event.name, url });
        return;
      }
      if (await copyText(url)) notify(t('site.event.linkCopied'));
      else notify(`${t('share.copyManually')} ${url}`, 'error');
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
            toIcs({ uid: event.slug, title: event.name, startsAt: event.startsAt, endsAt: event.endsAt, location: location || meetingUrl, description, url }),
          )
        }
      >
        {t('site.event.addToCalendar')}
      </Button>
      <Button variant="outline" onClick={() => void share()}>{t('site.event.share')}</Button>
    </div>
  );
}
