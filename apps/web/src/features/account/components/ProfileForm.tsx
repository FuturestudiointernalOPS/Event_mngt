import { ACCOUNT_GOALS, updateAccountProfileSchema, type AccountProfile, type UpdateAccountProfileRequest } from '@event-platform/shared';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { errorMessage } from '@/lib/errors';
import { accountApi } from '@/services/account.api';
import { authApi } from '@/services/auth.api';
import { useSessionStore } from '@/stores/session.store';

const TEXT_FIELDS = [
  { key: 'displayName', required: true, autoComplete: 'name' },
  { key: 'companyName', required: true, autoComplete: 'organization' },
  { key: 'jobTitle', required: true, autoComplete: 'organization-title' },
  { key: 'sector', required: false, autoComplete: 'off' },
  { key: 'phone', required: true, autoComplete: 'tel' },
  { key: 'country', required: true, autoComplete: 'country-name' },
  { key: 'city', required: true, autoComplete: 'address-level2' },
  { key: 'websiteUrl', required: false, autoComplete: 'url' },
] as const;

type Values = Record<(typeof TEXT_FIELDS)[number]['key'] | 'bio' | 'goal', string>;

const valuesOf = (profile: AccountProfile): Values => ({
  displayName: profile.displayName ?? '',
  companyName: profile.companyName ?? '',
  jobTitle: profile.jobTitle ?? '',
  sector: profile.sector ?? '',
  phone: profile.phone ?? '',
  country: profile.country ?? '',
  city: profile.city ?? '',
  websiteUrl: profile.websiteUrl ?? '',
  bio: profile.bio ?? '',
  goal: profile.goal ?? '',
});

/** The questions about a person, used at first sign-in and again in their settings. */
export function ProfileForm({ profile, submitLabel, onSaved }: { profile: AccountProfile; submitLabel: string; onSaved?: () => void }): JSX.Element {
  const { t } = useI18n();
  const [values, setValues] = useState<Values>(() => valuesOf(profile));
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof Values, value: string): void => setValues((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setFailure(null);
    const checked = updateAccountProfileSchema.safeParse(values);
    if (!checked.success) {
      setErrors(Object.fromEntries(checked.error.issues.map((issue) => {
        const key = issue.path[0] as keyof Values;
        return [key, key === 'websiteUrl' ? t('profile.websiteInvalid') : t('common.required')];
      })));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await accountApi.saveProfile(values as UpdateAccountProfileRequest);
      // The session carries the name and whether the questions were answered.
      const current = await authApi.me();
      useSessionStore.getState().setUser(current.user, current.memberships);
      onSaved?.();
    } catch (error) {
      setFailure(errorMessage(error, t('common.error')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => void submit(event)}>
      {TEXT_FIELDS.map((field) => (
        <Field key={field.key} label={`${t(`profile.${field.key}`)}${field.required ? ' *' : ''}`} htmlFor={`profile-${field.key}`} error={errors[field.key]}>
          <Input id={`profile-${field.key}`} autoComplete={field.autoComplete} value={values[field.key]} onChange={(e) => set(field.key, e.target.value)} />
        </Field>
      ))}
      <div className="sm:col-span-2">
        <Field label={`${t('profile.goal')} *`} htmlFor="profile-goal" error={errors.goal}>
          <Select id="profile-goal" value={values.goal} onChange={(e) => set('goal', e.target.value)}>
            <option value="" />
            {ACCOUNT_GOALS.map((goal) => <option key={goal} value={goal}>{t(`profile.goal.${goal}`)}</option>)}
          </Select>
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={t('profile.bio')} htmlFor="profile-bio" error={errors.bio}>
          <textarea id="profile-bio" rows={4} maxLength={600} className="w-full rounded-brand border border-control bg-brand-surface px-3.5 py-3" value={values.bio} onChange={(e) => set('bio', e.target.value)} />
        </Field>
      </div>
      {failure ? <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{failure}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={busy}>{busy ? t('common.saving') : submitLabel}</Button>
      </div>
    </form>
  );
}
