import type { PlatformEvent } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Pill, toneForStatus } from '@/components/ui/section';
import { useStatusLabel } from '@/lib/status';

/** One event in the platform console: name, organisation, date, registrations and status. */
export function PlatformEventRow({ event }: { event: PlatformEvent }): JSX.Element {
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <span className="font-semibold text-brand-text">{event.name}</span>
        <p className="tnum truncate text-xs text-muted">{event.organizationName} · {when.format(new Date(event.startsAt))}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="tnum text-sm font-semibold">{event.registrations} <span className="text-xs font-normal text-muted">{t('plat.d.regsLabel')}</span></span>
        <Pill tone={toneForStatus(event.status)}>{statusLabel(event.status)}</Pill>
      </div>
    </li>
  );
}
