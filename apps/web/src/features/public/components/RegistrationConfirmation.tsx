import type { BadgeDesign, RecognizedRegistration } from '@event-platform/shared';
import type { ComponentProps } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button, LinkButton } from '@/components/ui/button';
import { BadgeCard } from '@/features/participant/components/BadgeCard';
import { paths } from '@/lib/paths';
import { EventActions } from './EventActions';

export type Confirmation = NonNullable<RecognizedRegistration['registration']>;

/** The confirmation of a registration, just sent or remembered by this browser. */
export function RegistrationConfirmation({
  confirmation,
  event,
  eventSlug,
  eventName,
  categoryName,
  justSent,
  onSomeoneElse,
}: {
  confirmation: Confirmation;
  event: ComponentProps<typeof EventActions>['event'] & { badgeDesign?: BadgeDesign | null };
  eventSlug: string;
  eventName: string;
  categoryName: string | null;
  /** The badge file is saved on its own only right after signing up, not on every visit. */
  justSent: boolean;
  onSomeoneElse: () => void;
}): JSX.Element {
  const { t } = useI18n();
  const { receipt, firstName, lastName } = confirmation;
  return (
    <div role="status" className="space-y-4">
      <p className="text-2xl font-bold text-brand-text">{t('reg.doneConfirmed')}</p>
      <p className="rounded-brand border-2 border-dashed border-line-strong p-4 text-lg font-semibold">{receipt.reference}</p>
      {receipt.badgeCode ? (
        <>
          <BadgeCard
            autoDownload={justSent}
            payload={receipt.badgeCode}
            reference={receipt.reference}
            eventName={eventName}
            eventSlug={eventSlug}
            design={event.badgeDesign}
            name={`${firstName} ${lastName}`}
            category={categoryName}
          />
          <p className="text-center text-sm text-muted">{t('badge.keep')}</p>
        </>
      ) : (
        <p className="text-sm text-muted">{t('badge.byEmail')}</p>
      )}
      <EventActions event={event} reference={receipt.reference} meetingUrl={receipt.meetingUrl} />
      <div className="flex flex-wrap gap-3">
        <LinkButton to={paths.publicEvent(eventSlug)} variant="outline">{t('site.event.back')}</LinkButton>
        <Button variant="ghost" onClick={onSomeoneElse}>{t('reg.someoneElse')}</Button>
      </div>
    </div>
  );
}
