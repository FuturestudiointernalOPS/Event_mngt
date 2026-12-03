import { useMutation } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import type { EventDetail } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/section';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { errorMessage } from '@/lib/errors';
import { eventAdminApi } from '@/services/event-admin.api';
import { LockableField } from './LockableField';

interface Props {
  slug: string;
  event: EventDetail;
  onSaved: (updated: EventDetail) => void;
}

const valuesOf = (event: EventDetail) => ({
  name: event.name,
  description: event.description ?? '',
  venueName: event.venueName ?? '',
  venueAddress: event.venueAddress ?? '',
  // Asked only for an event that is joined online.
  ...(event.format === 'ONLINE' || event.format === 'HYBRID' ? { meetingUrl: event.meetingUrl ?? '' } : {}),
});

/** The descriptive fields of an event, each opened for editing with its pencil. */
export function EventDetailsForm({ slug, event, onSaved }: Props): JSX.Element {
  const { t } = useI18n();
  const [draft, setDraft] = useState(() => valuesOf(event));
  // Changing it rebuilds the fields, which locks them again.
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const saved = valuesOf(event);
  const changed = (Object.keys(saved) as Array<keyof typeof saved>).some((key) => draft[key] !== saved[key]);
  const unsaved = useCallback(() => changed, [changed]);

  const lock = (values: ReturnType<typeof valuesOf>): void => {
    setDraft(values);
    setError(null);
    setRound((n) => n + 1);
  };

  const save = useMutation({
    mutationFn: () => eventAdminApi.update(slug, event.id, draft),
    onSuccess: (updated) => {
      onSaved(updated);
      lock(valuesOf(updated));
    },
    onError: (e) => setError(errorMessage(e, t('common.error'))),
  });

  const field = (key: keyof typeof draft, id: string, label: string) => ({
    id,
    label,
    value: draft[key] ?? '',
    original: saved[key] ?? '',
    onChange: (value: string) => setDraft((current) => ({ ...current, [key]: value })),
  });

  return (
    <Section title={t('event.edit')}>
      <UnsavedChangesGuard when={unsaved} />
      {error ? <p role="alert" className="mb-3 rounded-brand bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <LockableField key={`name-${round}`} {...field('name', 'ev-name', t('events.name'))} required minLength={3} />
        <LockableField key={`venueName-${round}`} {...field('venueName', 'ev-venue', t('events.venue'))} />
        <LockableField key={`venueAddress-${round}`} {...field('venueAddress', 'ev-address', t('event.address'))} />
        {saved.meetingUrl !== undefined ? <LockableField key={`meetingUrl-${round}`} {...field('meetingUrl', 'ev-meeting', t('event.meetingUrl'))} /> : null}
        <div className="sm:col-span-2">
          <LockableField key={`description-${round}`} {...field('description', 'ev-desc', t('event.description'))} multiline />
        </div>
        {changed ? (
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <Button type="submit" disabled={save.isPending}>{save.isPending ? t('common.saving') : t('common.save')}</Button>
            <Button variant="outline" disabled={save.isPending} onClick={() => lock(saved)}>{t('common.cancel')}</Button>
          </div>
        ) : null}
      </form>
    </Section>
  );
}
