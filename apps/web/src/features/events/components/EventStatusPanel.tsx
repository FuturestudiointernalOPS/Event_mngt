import { paths } from '@/lib/paths';
import type { ReactNode } from 'react';
import type { EventDetail } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button, TextLink } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import type { EventAction } from '@/services/event-admin.api';
import { useSessionStore } from '@/stores/session.store';
import { registrationReadiness, type CheckKey } from '../registration-readiness';

interface Props {
  event: EventDetail;
  canPublish: boolean;
  canEdit: boolean;
  busy: boolean;
  /** Sits on the line that says whether registrations are open. */
  headerAction?: ReactNode;
  onAction: (action: EventAction) => void;
  onVisibility: (visibility: 'PUBLIC' | 'UNLISTED') => void;
}

/** What is really happening with registrations, what blocks them, and the way to fix it. */
export function EventStatusPanel({ event, canPublish, canEdit, busy, headerAction, onAction, onVisibility }: Props): JSX.Element {
  const { t } = useI18n();
  const isPlatformAdmin = useSessionStore((state) => state.user?.isPlatformAdmin === true);
  const { open, checks } = registrationReadiness(event);
  const { status } = event;
  const over = ['COMPLETED', 'CANCELLED', 'ARCHIVED'].includes(status);
  const ended = new Date(event.endsAt).getTime() < Date.now();

  const action = (name: EventAction, label: string, variant: 'primary' | 'outline' | 'danger' = 'outline'): JSX.Element => (
    <Button key={name} size="sm" variant={variant} disabled={busy} onClick={() => onAction(name)}>{label}</Button>
  );

  const fixes: Record<CheckKey, JSX.Element | null> = {
    published: status === 'DRAFT' && canPublish ? action('publish', t('events.publish'), 'primary') : null,
    visible:
      canEdit && !over ? (
        <span className="flex flex-wrap gap-2">
          <Button size="sm" disabled={busy} onClick={() => onVisibility('PUBLIC')}>{t('state.makePublic')}</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => onVisibility('UNLISTED')}>{t('state.makeUnlisted')}</Button>
        </span>
      ) : null,
    module: isPlatformAdmin ? (
      <TextLink to={paths.platformOrganizations}>{t('state.openConsole')}</TextLink>
    ) : (
      <span className="text-sm text-muted">{t('state.askAdmin')}</span>
    ),
    window: status === 'REGISTRATION_CLOSED' && canPublish ? action('open-registration', t('event.openRegistration'), 'primary') : null,
  };

  return (
    <section aria-label={t('state.title')} className="rounded-card border border-line bg-brand-surface shadow-[var(--shadow-card)]">
      <div className={cn('flex flex-wrap items-center justify-between gap-3 rounded-t-card px-5 py-4', open ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning-text')}>
        <div role="status">
          <h2 className="text-xl font-bold">{open ? t('state.open') : t('state.closed')}</h2>
          <p className="text-sm">{open ? t('state.openHint') : t('state.closedHint')}</p>
        </div>
        {headerAction}
      </div>

      <ul className="divide-y divide-line px-5">
        {checks.map((check) => (
          <li key={check.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span className="flex items-center gap-3">
              <span aria-hidden="true" className={cn('flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold', check.ok ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger')}>
                {check.ok ? '✓' : '✕'}
              </span>
              <span>{t(`state.${check.key}.${check.ok ? 'yes' : 'no'}`)}</span>
            </span>
            {check.ok ? null : fixes[check.key]}
          </li>
        ))}
      </ul>

      {ended && !over ? <p className="mx-5 mb-3 rounded-brand bg-warning-soft p-3 text-sm text-warning-text">{t('state.ended')}</p> : null}

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-4">
        <span className="mr-2 text-sm font-semibold text-muted">{t('state.actions')}</span>
        {canPublish && ['PUBLISHED', 'REGISTRATION_OPEN'].includes(status) ? action('close-registration', t('event.closeRegistration')) : null}
        {canPublish && status === 'PUBLISHED' ? action('unpublish', t('event.unpublish')) : null}
        {canPublish && ['PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED'].includes(status) ? action('complete', t('event.complete')) : null}
        {canEdit ? action('duplicate', t('event.duplicate')) : null}
        {canPublish && ['DRAFT', 'COMPLETED', 'CANCELLED'].includes(status) ? action('archive', t('event.archive')) : null}
        {canPublish && !over ? <span className="ml-auto">{action('cancel', t('state.cancelEvent'), 'danger')}</span> : null}
      </div>
    </section>
  );
}
