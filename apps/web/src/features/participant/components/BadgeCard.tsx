import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { downloadBadge, renderBadge, type BadgeContent } from './badge-image';

/** The participant's badge: what is shown is exactly the file that gets downloaded. */
export function BadgeCard({
  payload,
  name,
  eventName,
  category,
  reference,
  photo = null,
  autoDownload = false,
}: BadgeContent & { autoDownload?: boolean }): JSX.Element {
  const { t } = useI18n();
  const [src, setSrc] = useState<string | null>(null);
  const content = { payload, name, eventName, category, reference, photo };

  // Right after signing up the file is saved without a click; the button stays as a fallback.
  const saved = useRef(false);
  useEffect(() => {
    if (!autoDownload || saved.current) return;
    saved.current = true;
    void downloadBadge({ payload, name, eventName, category, reference, photo });
  }, [autoDownload, payload, name, eventName, category, reference, photo]);

  useEffect(() => {
    let cancelled = false;
    void renderBadge({ payload, name, eventName, category, reference, photo }).then((url) => {
      if (!cancelled) setSrc(url);
    });
    return () => { cancelled = true; };
  }, [payload, name, eventName, category, reference, photo]);

  return (
    <div className="mx-auto w-full max-w-xs space-y-3">
      {src ? (
        <img src={src} alt={`${name} · ${eventName} · ${reference}`} className="w-full drop-shadow-xl" />
      ) : (
        <div className="aspect-[16/25] w-full animate-pulse rounded-hero bg-primary-soft" />
      )}
      <Button className="w-full" onClick={() => void downloadBadge(content)}>
        {t('badge.download')}
      </Button>
    </div>
  );
}
