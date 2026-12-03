import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { cn } from '@/lib/cn';

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

interface ImagePickerProps {
  label: string;
  /** Image already saved (shown until a new one is chosen). */
  currentUrl?: string | null;
  /** Called with a valid file. Return a promise to show a "saving" state. */
  onSelect: (file: File) => void | Promise<void>;
  /** `wide` suits banners, `square` suits logos. */
  shape?: 'wide' | 'square';
  hint?: string;
  accept?: string;
  busy?: boolean;
}

/** Click-or-drop image box with a live preview; checks type and size before anything is sent. */
export function ImagePicker({ label, currentUrl, onSelect, shape = 'square', hint, accept, busy }: ImagePickerProps): JSX.Element {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function take(file: File | undefined): Promise<void> {
    if (!file) return;
    const allowed = accept ? accept.split(',') : TYPES;
    if (!allowed.includes(file.type)) return setError(t('image.badType'));
    if (file.size > MAX_BYTES) return setError(t('image.tooBig'));
    setError(null);
    setPreview(URL.createObjectURL(file));
    setSaving(true);
    try {
      await onSelect(file);
    } catch (e) {
      setPreview(null);
      setError(e instanceof Error ? e.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  const shown = preview ?? currentUrl ?? null;
  const working = busy || saving;

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-brand-text">{label}</p>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
        className={cn(
          'group relative flex w-full items-center justify-center overflow-hidden rounded-card border-2 border-dashed border-line-strong bg-primary-softer text-muted transition hover:border-brand-primary',
          shape === 'wide' ? 'aspect-[16/6] max-w-xl' : 'h-28 max-w-[14rem]',
          over && 'border-brand-primary bg-primary-soft',
        )}
      >
        {shown ? (
          <>
            <img src={shown} alt="" className={cn('h-full w-full', shape === 'wide' ? 'object-cover' : 'object-contain p-3')} />
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-semibold text-white opacity-0 transition group-hover:opacity-100">
              {t('image.replace')}
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1 px-3 text-center text-xs">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
            </svg>
            <span className="font-semibold text-brand-link">{t('image.choose')}</span>
            <span>{t('image.drop')}</span>
          </span>
        )}
        {working ? <span className="absolute inset-0 flex items-center justify-center bg-brand-surface/70 text-xs font-semibold">{t('common.saving')}</span> : null}
      </button>
      <input ref={input} type="file" hidden accept={accept ?? TYPES.join(',')} onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
      <p className="text-xs text-muted">{hint ?? t('image.hint')}</p>
      {error ? <p role="alert" className="text-xs font-medium text-danger">{error}</p> : null}
    </div>
  );
}
