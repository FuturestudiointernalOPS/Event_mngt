import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CAPABILITY_KEYS, type EventStaffEntry } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Pill, Section } from '@/components/ui/section';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { eventStaffApi } from '@/services/event-staff.api';
import { confirmAction } from '@/stores/feedback.store';
import type { EventOutletContext } from '../pages/EventLayout';

/** The people who scan badges at the door of this event: add by e-mail, or take off. */
export function StaffPanel({ slug, eventId, event, can }: EventOutletContext): JSX.Element {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const key = ['event-staff', slug, eventId];
  const staff = useQuery({ queryKey: key, queryFn: () => eventStaffApi.list(slug, eventId) });
  const fail = (error: unknown): void => setNotice(errorMessage(error, t('common.error')));
  const refresh = (): Promise<void> => queryClient.invalidateQueries({ queryKey: key });

  const add = useMutation({
    mutationFn: () => eventStaffApi.add(slug, eventId, email.trim()),
    onSuccess: (entry) => {
      setEmail('');
      setNotice(t(entry.kind === 'INVITED' ? 'staff.invited' : 'staff.added'));
      void refresh();
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => eventStaffApi.remove(slug, eventId, id),
    onSuccess: () => {
      setNotice(null);
      void refresh();
    },
    onError: fail,
  });

  async function confirmRemove(entry: EventStaffEntry): Promise<void> {
    const accepted = await confirmAction({
      title: t('ux.confirm.title'),
      message: t('staff.removeConfirm', { email: entry.email }),
      confirmLabel: t('staff.remove'),
      danger: true,
    });
    if (accepted) remove.mutate(entry.id);
  }

  if (staff.isLoading) return <LoadingState label={t('common.loading')} />;
  if (staff.isError || !staff.data) {
    return <ErrorState message={errorMessage(staff.error, t('common.error'))} onRetry={() => void staff.refetch()} retryLabel={t('common.retry')} />;
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">{t('staff.lead')}</p>
      {!event.enabledModules.includes('checkin') ? (
        <p role="alert" className="rounded-brand bg-warning-soft p-3 text-sm text-warning-text">{t('staff.moduleOff')}</p>
      ) : null}
      {notice ? <p role="status" className="rounded-brand bg-brand-surface p-3 text-sm">{notice}</p> : null}

      {can(CAPABILITY_KEYS.organizationInviteMembers) ? (
        <Section title={t('staff.add')}>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              add.mutate();
            }}
          >
            <div className="min-w-56 flex-1">
              <Field label={t('auth.email')} htmlFor="staff-email">
                <Input id="staff-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
            </div>
            <Button type="submit" disabled={add.isPending}>{add.isPending ? t('common.saving') : t('staff.send')}</Button>
          </form>
        </Section>
      ) : null}

      <Section title={t('staff.list')}>
        {staff.data.length === 0 ? <p className="text-sm text-muted">{t('staff.empty')}</p> : null}
        <ul className="divide-y divide-line">
          {staff.data.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{entry.displayName ?? entry.email}</p>
                {entry.displayName ? <p className="truncate text-xs text-muted">{entry.email}</p> : null}
              </div>
              <div className="flex items-center gap-2">
                <Pill tone={entry.kind === 'MEMBER' ? 'success' : 'warning'}>{t(entry.kind === 'MEMBER' ? 'staff.active' : 'staff.waiting')}</Pill>
                {can(CAPABILITY_KEYS.organizationRemoveMembers) ? (
                  <Button size="sm" variant="danger" disabled={remove.isPending} onClick={() => void confirmRemove(entry)}>
                    {t('staff.remove')}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
