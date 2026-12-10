import { BadgeDesigner } from '../components/BadgeDesigner';
import { paths } from '@/lib/paths';
import { confirmAction } from '@/stores/feedback.store';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { EventDetail } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { errorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { eventAdminApi, type EventAction } from '@/services/event-admin.api';
import { EventAppearance } from '../components/EventAppearance';
import { EventDetailsForm } from '../components/EventDetailsForm';
import { EventStatusPanel } from '../components/EventStatusPanel';
import { registrationReadiness } from '../registration-readiness';
import { ShareLinks } from '../components/ShareLinks';
import type { EventOutletContext } from '../pages/EventLayout';

/** Status, lifecycle actions, links, details and appearance. */
export default function OverviewTab(): JSX.Element {
  const { slug, eventId, event, can } = useOutletContext<EventOutletContext>();
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const editable = !['COMPLETED', 'CANCELLED', 'ARCHIVED'].includes(event.status);
  // Publishing and every status transition share one capability; editing and duplicating
  // follow `events.create`, exactly as the API authorises them.
  const canPublish = can('events.publish');
  const canEdit = can('events.create');

  const refresh = (updated: EventDetail): void => {
    queryClient.setQueryData(queryKeys.event(slug, eventId), updated);
    void queryClient.invalidateQueries({ queryKey: queryKeys.events(slug) });
    setError(null);
  };

  const act = useMutation({
    mutationFn: (action: EventAction) => eventAdminApi.act(slug, eventId, action),
    onSuccess: (updated, action) => {
      if (action === 'duplicate') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.events(slug) });
        navigate(paths.event(slug, updated.slug));
        return;
      }
      refresh(updated);
    },
    onError: (e) => setError(errorMessage(e, t('common.error'))),
  });

  const visibility = useMutation({
    mutationFn: (value: 'PUBLIC' | 'UNLISTED') => eventAdminApi.update(slug, eventId, { visibility: value }),
    onSuccess: refresh,
    onError: (e) => setError(errorMessage(e, t('common.error'))),
  });

  /** Cancelling and archiving cannot be undone: they ask first. */
  async function run(action: EventAction): Promise<void> {
    const key = action === 'cancel' ? 'ux.cancelEvent' : action === 'archive' ? 'ux.archive' : null;
    if (key) {
      const ok = await confirmAction({ title: t(`${key}.title`), message: t(`${key}.body`), confirmLabel: t(`${key}.confirm`), danger: true });
      if (!ok) return;
    }
    act.mutate(action);
  }

  return (
    <div className="space-y-5">
      {error ? <p role="alert" className="rounded-brand bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}
      <EventStatusPanel
        event={event}
        canPublish={canPublish}
        canEdit={canEdit}
        busy={act.isPending || visibility.isPending}
        onAction={(action) => void run(action)}
        onVisibility={(value) => visibility.mutate(value)}
      />

      <ShareLinks slug={event.slug} status={event.status} visibility={event.visibility} registrationBlockers={registrationReadiness(event).checks.filter((c) => !c.ok).map((c) => c.key)} />

      {canEdit && editable ? <EventDetailsForm slug={slug} event={event} onSaved={refresh} /> : null}
      {canEdit && editable ? <EventAppearance slug={slug} event={event} /> : null}
      {canEdit && editable && event.enabledModules.includes('registration') ? <BadgeDesigner slug={slug} event={event} /> : null}
    </div>
  );
}
