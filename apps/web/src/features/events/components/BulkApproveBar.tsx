import { useMutation } from '@tanstack/react-query';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { eventAdminApi } from '@/services/event-admin.api';
import { confirmAction, notify } from '@/stores/feedback.store';
import { approveMany } from './approve-many';

/** Appears once pending rows are ticked. Badge e-mails cannot be recalled, hence the question. */
export function BulkApproveBar({
  slug,
  eventId,
  ids,
  onDone,
}: {
  slug: string;
  eventId: string;
  ids: string[];
  /** Called with the ids that could not be approved, to keep them selected. */
  onDone: (failed: string[]) => void;
}): JSX.Element | null {
  const { t } = useI18n();
  const bulk = useMutation({
    mutationFn: () => approveMany(ids, (id) => eventAdminApi.approve(slug, eventId, id, {})),
    meta: { silent: true },
    onSuccess: ({ approved, failed }) => {
      if (approved > 0) notify(t('reg.bulk.done', { n: approved }));
      if (failed.length > 0) notify(t('reg.bulk.failed', { n: failed.length }), 'error');
      onDone(failed);
    },
  });

  if (ids.length === 0) return null;

  async function run(): Promise<void> {
    const ok = await confirmAction({
      title: t('ux.confirm.title'),
      message: t('reg.bulk.confirm', { n: ids.length }),
      confirmLabel: t('reg.bulk.action'),
    });
    if (ok) bulk.mutate();
  }

  return (
    <div className="sticky bottom-3 z-10 mt-3 flex flex-wrap items-center gap-3 rounded-brand bg-night px-4 py-3 text-white">
      <strong>{t('reg.bulk.selected', { n: ids.length })}</strong>
      <Button size="sm" variant="accent" disabled={bulk.isPending} onClick={() => void run()}>
        {bulk.isPending ? t('common.saving') : t('reg.bulk.action')}
      </Button>
    </div>
  );
}
