import { notify } from '@/stores/feedback.store';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/section';
import { copyText } from '@/lib/clipboard';
import { publicOrigin } from '@/lib/public-origin';
import type { TranslationKey } from '@/lib/i18n';
import type { CheckKey } from '../registration-readiness';
import { isShareable, shareLinks } from './share-links';

/** The public addresses of the event, each with a copy button. */
export function ShareLinks({
  slug,
  status,
  visibility,
  registrationBlockers = [],
}: {
  slug: string;
  status: string;
  visibility: string;
  /** Why the registration link would answer "not found" or "closed"; empty when it works. */
  registrationBlockers?: CheckKey[];
}): JSX.Element {
  const { t } = useI18n();
  const [copied, setCopied] = useState<string | null>(null);
  const shareable = isShareable(status, visibility);

  async function copy(url: string): Promise<void> {
    if (!(await copyText(url))) {
      notify(`${t('share.copyManually')} ${url}`, 'error');
      return;
    }
    setCopied(url);
    window.setTimeout(() => setCopied(null), 1800);
  }

  return (
    <Section title={t('share.title')}>
      {shareable ? null : <p className="mb-3 rounded-brand bg-warning-soft p-3 text-sm text-warning-text">{t('share.notLive')}</p>}
      <ul className="divide-y divide-line">
        {shareLinks(publicOrigin(), slug).map((link) => {
          const blockers = link.key === 'register' ? registrationBlockers : [];
          const enabled = shareable && blockers.length === 0;
          return (
          <li key={link.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-brand-text">{t(`share.${link.key}` as TranslationKey)}</p>
              <p className="truncate font-mono text-xs text-muted">{link.url}</p>
              {blockers.length > 0 ? (
                <div className="mt-2 text-xs text-warning-text">
                  <p className="font-semibold">{t('share.blocked')}</p>
                  <ul className="list-disc pl-4">
                    {blockers.map((key) => (
                      <li key={key}>{t(`share.blocked.${key}`)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <a href={link.url} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline" type="button" disabled={!enabled}>{t('share.open')}</Button>
              </a>
              <Button size="sm" type="button" disabled={!enabled} onClick={() => void copy(link.url)}>
                {copied === link.url ? t('share.copied') : t('share.copy')}
              </Button>
            </div>
          </li>
          );
        })}
      </ul>
    </Section>
  );
}
