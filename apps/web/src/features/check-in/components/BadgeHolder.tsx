import type { BadgeLookup } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { cn } from '@/lib/cn';

/** Who the scanned badge belongs to and which event they are registered for. */
export function BadgeHolder({ lookup, eventId }: { lookup: BadgeLookup; eventId: string }): JSX.Element {
  const { t, locale } = useI18n();
  const badge = lookup.badge;

  if (!badge) {
    return <p role="status" className="rounded-card bg-danger-soft p-4 text-center font-semibold text-danger">{t('checkin.holder.unknown')}</p>;
  }

  const here = badge.event.id === eventId;
  const valid = badge.badgeStatus === 'ISSUED' && badge.registrationStatus === 'APPROVED';

  return (
    <div role="status" className="rounded-card border border-line bg-brand-surface p-4 text-sm">
      <p className={cn('font-semibold', !valid ? 'text-danger' : here ? 'text-success' : 'text-warning-text')}>
        {!valid ? t('checkin.holder.revoked') : here ? t('checkin.holder.here') : t('checkin.holder.elsewhere')}
      </p>
      <p className="mt-2 text-lg font-semibold text-brand-text">{badge.displayName}</p>
      <p className="text-muted">{[badge.category, badge.reference].filter(Boolean).join(' · ')}</p>
      <p className="mt-2 font-semibold text-brand-text">{badge.event.name}</p>
      <p className="text-muted">
        {[new Date(badge.event.startsAt).toLocaleString(locale), badge.event.venueName].filter(Boolean).join(' · ')}
      </p>
    </div>
  );
}
