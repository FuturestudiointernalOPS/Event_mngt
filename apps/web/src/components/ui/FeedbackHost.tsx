import { useI18n } from '@/app/providers/I18nProvider';
import { cn } from '@/lib/cn';
import { useFeedbackStore } from '@/stores/feedback.store';
import { ConfirmDialog } from './ConfirmDialog';

/** Renders the toasts and the pending confirmation. Mounted once, at the root. */
export function FeedbackHost(): JSX.Element {
  const { t } = useI18n();
  const { toasts, pending, dismiss, answer } = useFeedbackStore();

  return (
    <>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            role={toast.tone === 'error' ? 'alert' : 'status'}
            title={t('ux.close')}
            onClick={() => dismiss(toast.id)}
            className={cn(
              'page-enter pointer-events-auto max-w-md rounded-card border px-4 py-3 text-sm font-medium shadow-[var(--shadow-card)]',
              toast.tone === 'success' ? 'border-success/30 bg-success-soft text-success' : 'border-danger/30 bg-danger-soft text-danger',
            )}
          >
            {toast.message}
          </button>
        ))}
      </div>
      {pending ? (
        <ConfirmDialog
          key={pending.message}
          title={pending.title}
          message={pending.message}
          confirmLabel={pending.confirmLabel}
          danger={pending.danger}
          onConfirm={() => answer(true)}
          onCancel={() => answer(false)}
        />
      ) : null}
    </>
  );
}
