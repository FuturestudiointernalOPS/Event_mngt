import { BADGE_TEMPLATES, type BadgeDesign, type EventDetail } from '@event-platform/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Section } from '@/components/ui/section';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import type { TranslationKey } from '@/lib/i18n';
import { queryKeys } from '@/lib/query-keys';
import { eventAdminApi } from '@/services/event-admin.api';
import { notify } from '@/stores/feedback.store';
import { badgeDesignOf } from '../badge-design-of';
import { BadgePreview } from './BadgePreview';

const COLOURS = [
  { key: 'mainColor', label: 'badgeDesign.main', fallback: '#6a45f5' },
  { key: 'accentColor', label: 'badgeDesign.accent', fallback: '#9b5cf0' },
] as const;

/** The organiser picks the layout, the colours and the headline of the event's badges. */
export function BadgeDesigner({ slug, event }: { slug: string; event: EventDetail }): JSX.Element {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [design, setDesign] = useState<BadgeDesign>({ ...(event.badgeDesign ?? {}) });
  const shown = badgeDesignOf({ badgeDesign: design, brandOverrides: event.brandOverrides });

  const save = useMutation({
    mutationFn: (value: BadgeDesign | null) => eventAdminApi.update(slug, event.id, { badgeDesign: value }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.event(slug, event.id), updated);
      setDesign({ ...(updated.badgeDesign ?? {}) });
      notify(t('badgeDesign.saved'));
    },
    meta: { silent: true },
  });

  return (
    <Section title={t('badgeDesign.title')}>
      <p className="mb-3 text-sm text-muted">{t('badgeDesign.hint')}</p>
      {save.isError ? <p role="alert" className="mb-3 text-sm font-medium text-danger">{errorMessage(save.error, t('common.error'))}</p> : null}
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {[undefined, ...BADGE_TEMPLATES].map((template) => {
          const chosen = design.template === template;
          return (
            <li key={template ?? 'auto'}>
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() => setDesign({ ...design, template })}
                className={cn('w-full rounded-brand border-2 p-1.5 text-xs font-semibold text-brand-text', chosen ? 'border-brand-primary bg-primary-soft' : 'border-transparent hover:border-line-strong')}
              >
                <BadgePreview eventName={event.name} eventSlug={event.slug} design={{ ...shown, template }} />
                <span className="mt-1 block">{t(`badgeDesign.${template ?? 'auto'}` as TranslationKey)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        {COLOURS.map(({ key, label, fallback }) => (
          <label key={key} className="text-sm">
            <span className="block">{t(label)}</span>
            <input type="color" className="h-10 w-14" value={shown[key] ?? fallback} onChange={(e) => setDesign({ ...design, [key]: e.target.value })} />
          </label>
        ))}
        <Field label={t('badgeDesign.headline')} htmlFor="badge-headline" hint={t('badgeDesign.headlineHint')}>
          <Input id="badge-headline" maxLength={24} value={design.headline ?? ''} onChange={(e) => setDesign({ ...design, headline: e.target.value })} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button size="sm" disabled={save.isPending} onClick={() => save.mutate(design)}>{t('badgeDesign.save')}</Button>
        <Button size="sm" variant="secondary" disabled={save.isPending} onClick={() => save.mutate(null)}>{t('badgeDesign.reset')}</Button>
      </div>
    </Section>
  );
}
