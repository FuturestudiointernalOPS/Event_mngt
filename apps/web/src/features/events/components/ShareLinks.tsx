import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/section';
import type { TranslationKey } from '@/lib/i18n';
import { isShareable, shareLinks } from './share-links';

/** The public addresses of the event, each with a copy button. */
export function ShareLinks({ slug, status, visibility }: { slug: string; status: string; visibility: string }): JSX.Element {
  const { t } = useI18n();
  const [copied, setCopied] = useState<string | null>(null);
  const shareable = isShareable(status, visibility);

  async function copy(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      window.prompt(t('share.copyManually'), url);
    }
  }

  return (
    <Section title={t('share.title')}>
      {shareable ? null : <p className="mb-3 rounded-brand bg-warning-soft p-3 text-sm text-warning-text">{t('share.notLive')}</p>}
      <ul className="divide-y divide-line">
        {shareLinks(window.location.origin, slug).map((link) => (
          <li key={link.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-brand-text">{t(`share.${link.key}` as TranslationKey)}</p>
              <p className="truncate font-mono text-xs text-muted">{link.url}</p>
            </div>
            <div className="flex items-center gap-2">
              <a href={link.url} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline" type="button" disabled={!shareable}>{t('share.open')}</Button>
              </a>
              <Button size="sm" type="button" disabled={!shareable} onClick={() => void copy(link.url)}>
                {copied === link.url ? t('share.copied') : t('share.copy')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
