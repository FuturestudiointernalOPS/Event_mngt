import { useRef, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { squarePhoto } from '../square-photo';

/** Picks the badge photo and previews it round, as it will be printed. */
export function PhotoField({ photo, onPhoto, missing }: { photo: string | null; onPhoto: (photo: string | null) => void; missing: boolean }): JSX.Element {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [unreadable, setUnreadable] = useState(false);

  async function take(file: File | undefined): Promise<void> {
    if (!file) return;
    try {
      onPhoto(await squarePhoto(file));
      setUnreadable(false);
    } catch {
      setUnreadable(true);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-brand-text">{t('photo.label')}</p>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-line-strong bg-primary-soft text-muted">
          {photo ? (
            <img src={photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" strokeLinecap="round" />
            </svg>
          )}
        </div>
        <Button variant="outline" onClick={() => input.current?.click()}>
          {photo ? t('photo.change') : t('photo.choose')}
        </Button>
        <input ref={input} id="photo" type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <p className="text-xs text-muted">{t('photo.hint')}</p>
      {missing && !photo ? <p role="alert" className="text-xs font-medium text-danger">{t('photo.required')}</p> : null}
      {unreadable ? <p role="alert" className="text-xs font-medium text-danger">{t('photo.unreadable')}</p> : null}
    </div>
  );
}
