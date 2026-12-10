import type { BadgeDesign } from '@event-platform/shared';
import { useEffect, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { renderBadge } from '@/features/participant/components/badge-image';

/** A sample badge, drawn by the same code as the real ones. */
export function BadgePreview({ eventName, eventSlug, design }: { eventName: string; eventSlug: string; design: BadgeDesign }): JSX.Element {
  const { t } = useI18n();
  const sample = t('badgeDesign.sample');
  const [src, setSrc] = useState<string | null>(null);
  const key = JSON.stringify(design);

  useEffect(() => {
    let cancelled = false;
    void renderBadge({
      payload: 'ep-badge:exemple',
      name: sample,
      eventName,
      eventSlug,
      category: 'VIP',
      reference: 'EXEMPLE',
      design: JSON.parse(key) as BadgeDesign,
    }).then((url) => {
      if (!cancelled) setSrc(url);
    });
    return () => { cancelled = true; };
  }, [eventName, eventSlug, key, sample]);

  return src ? <img src={src} alt="" className="w-full" /> : <span className="block aspect-[16/25] w-full rounded-brand bg-surface-container" />;
}
