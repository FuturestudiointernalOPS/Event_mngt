import { createPlatformOrganizationRequestSchema } from '@event-platform/shared';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Section } from '@/components/ui/section';

export interface CreateOrganizationFormProps {
  pending: boolean;
  error: string | null;
  onSubmit: (body: ReturnType<typeof createPlatformOrganizationRequestSchema.parse>) => void;
  onCancel: () => void;
}

/** A platform administrator creates a workspace for a customer and names its owner. */
export function CreateOrganizationForm(props: CreateOrganizationFormProps): JSX.Element {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [timeZone, setTimeZone] = useState('Africa/Porto-Novo');
  const [defaultLocale, setDefaultLocale] = useState<'fr' | 'en'>('fr');
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: React.FormEvent): void {
    event.preventDefault();
    const parsed = createPlatformOrganizationRequestSchema.safeParse({
      name,
      slug: slug || undefined,
      ownerEmail,
      timeZone,
      defaultLocale,
    });
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message ?? t('common.error'));
      return;
    }
    setProblem(null);
    props.onSubmit(parsed.data);
  }

  return (
    <Section title={t('plat.create.title')}>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label={t('plat.create.name')} htmlFor="org-name">
          <Input id="org-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t('plat.create.slug')} htmlFor="org-slug">
          <Input id="org-slug" placeholder="acme-events" autoComplete="off" value={slug} onChange={(e) => setSlug(e.target.value)} />
        </Field>
        <Field label={t('plat.create.owner')} htmlFor="org-owner">
          <Input id="org-owner" type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} />
        </Field>
        <Field label={t('plat.create.tz')} htmlFor="org-tz">
          <Input id="org-tz" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} />
        </Field>
        <Field label={t('plat.create.locale')} htmlFor="org-locale">
          <Select id="org-locale" value={defaultLocale} onChange={(e) => setDefaultLocale(e.target.value === 'en' ? 'en' : 'fr')}>
            <option value="fr">Français</option>
            <option value="en">English</option>
          </Select>
        </Field>
        {problem || props.error ? (
          <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{problem ?? props.error}</p>
        ) : null}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" disabled={props.pending}>{t('plat.create.submit')}</Button>
          <Button type="button" variant="outline" onClick={props.onCancel}>{t('plat.cancel')}</Button>
        </div>
      </form>
    </Section>
  );
}
