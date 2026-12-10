import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from './button';
import { Input } from './field';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  /** When set, the person must retype this text before the button unlocks (irreversible actions). */
  requireText?: string;
  requireHint?: string;
  danger?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** The one confirmation step: same look for every risky action. */
export function ConfirmDialog(props: ConfirmDialogProps): JSX.Element {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const cancel = useRef<HTMLButtonElement>(null);
  const unlocked = !props.requireText || typed.trim().toLowerCase() === props.requireText.toLowerCase();

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') props.onCancel(); };
    window.addEventListener('keydown', onKey);
    cancel.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [props]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={props.onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="page-enter w-full max-w-md space-y-4 rounded-card border border-line bg-brand-surface p-6 shadow-[var(--shadow-card)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-lg font-semibold text-brand-text">{props.title}</h2>
        <p className="text-sm text-muted">{props.message}</p>
        {props.requireText ? (
          <div className="space-y-1.5">
            <p className="text-xs text-muted">{props.requireHint}</p>
            <Input aria-label={props.requireHint} autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={props.requireText} />
          </div>
        ) : null}
        {props.error ? <p role="alert" className="text-sm font-medium text-danger">{props.error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button ref={cancel} variant="outline" onClick={props.onCancel}>{t('common.cancel')}</Button>
          <Button variant={props.danger ? 'danger' : 'primary'} disabled={!unlocked || props.busy} onClick={props.onConfirm}>
            {props.busy ? t('common.saving') : props.confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
