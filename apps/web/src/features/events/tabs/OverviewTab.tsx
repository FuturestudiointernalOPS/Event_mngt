import { paths } from '@/lib/paths';
import { confirmAction } from '@/stores/feedback.store';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { EventDetail } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { Section } from '@/components/ui/section';
import { errorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { eventAdminApi, type EventAction } from '@/services/event-admin.api';
import { CheckInButton } from '../components/CheckInButton';
import { EventAppearance } from '../components/EventAppearance';
import { EventStatusPanel } from '../components/EventStatusPanel';
import { registrationReadiness } from '../registration-readiness';
import { ShareLinks } from '../components/ShareLinks';
import type { EventOutletContext } from '../pages/EventLayout';

/** Details, lifecycle actions and a small editor for the descriptive fields. */
export default function OverviewTab(): JSX.Element {
  const { slug, eventId, event, can } = useOutletContext<EventOutletContext>();
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    name: event.name,
    description: event.description ?? '',
    venueName: event.venueName ?? '',
    venueAddress: event.venueAddress ?? '',
  });

  const changed =
    draft.name !== event.name ||
    draft.description !== (event.description ?? '') ||
    draft.venueName !== (event.venueName ?? '') ||
    draft.venueAddress !== (event.venueAddress ?? '');
  const unsaved = useCallback(() => changed, [changed]);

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

  const save = useMutation({
    mutationFn: () =>
      eventAdminApi.update(slug, eventId, {
        name: draft.name,
        description: draft.description,
        venueName: draft.venueName,
        venueAddress: draft.venueAddress,
      }),
    onSuccess: refresh,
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
      <UnsavedChangesGuard when={unsaved} />
      {error ? <p role="alert" className="rounded-brand bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}
      <EventStatusPanel
        event={event}
        canPublish={canPublish}
        canEdit={canEdit}
        busy={act.isPending || visibility.isPending}
        headerAction={<CheckInButton slug={slug} eventId={eventId} event={event} can={can} />}
        onAction={(action) => void run(action)}
        onVisibility={(value) => visibility.mutate(value)}
      />

      <ShareLinks slug={event.slug} status={event.status} visibility={event.visibility} registrationBlockers={registrationReadiness(event).checks.filter((c) => !c.ok).map((c) => c.key)} />

      {canEdit && editable ? (
        <Section title={t('event.edit')}>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <Field label={t('events.name')} htmlFor="ev-name">
              <Input id="ev-name" minLength={3} required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </Field>
            <Field label={t('events.venue')} htmlFor="ev-venue">
              <Input id="ev-venue" value={draft.venueName} onChange={(e) => setDraft({ ...draft, venueName: e.target.value })} />
            </Field>
            <Field label={t('event.address')} htmlFor="ev-address">
              <Input id="ev-address" value={draft.venueAddress} onChange={(e) => setDraft({ ...draft, venueAddress: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t('event.description')} htmlFor="ev-desc">
                <textarea
                  id="ev-desc"
                  rows={4}
                  className="w-full rounded-brand border border-line-strong bg-brand-surface px-3 py-2 text-sm"
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={save.isPending}>{save.isPending ? t('common.saving') : t('common.save')}</Button>
            </div>
          </form>
        </Section>
      ) : null}
      {canEdit && editable ? <EventAppearance slug={slug} event={event} /> : null}
    </div>
  );
}
