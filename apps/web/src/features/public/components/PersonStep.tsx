import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { PhotoField } from './PhotoField';
import { personProblems, type Person, type PersonProblem } from '../registration-steps';

/** First step: who is registering. Errors appear once a field is left, next to it. */
export function PersonStep({
  person,
  onChange,
  onContinue,
  photo,
  onPhoto,
}: {
  person: Person;
  onChange: (person: Person) => void;
  onContinue: () => void;
  /** Printed on the badge. */
  photo: string | null;
  onPhoto: (photo: string | null) => void;
}): JSX.Element {
  const { t } = useI18n();
  const [touched, setTouched] = useState<Partial<Record<keyof Person, boolean>>>({});
  const problems = personProblems(person);
  const [photoMissing, setPhotoMissing] = useState(false);

  const message = (key: keyof Person): string | undefined => {
    const problem: PersonProblem | undefined = touched[key] ? problems[key] : undefined;
    if (!problem) return undefined;
    return problem === 'email' ? t('site.reg.emailInvalid') : t('common.required');
  };

  const fields: Array<{ key: keyof Person; id: string; label: string; type: string; autoComplete: string; hint?: string }> = [
    { key: 'firstName', id: 'first', label: `${t('reg.firstName')} *`, type: 'text', autoComplete: 'given-name' },
    { key: 'lastName', id: 'last', label: `${t('reg.lastName')} *`, type: 'text', autoComplete: 'family-name' },
    { key: 'email', id: 'email', label: `${t('auth.email')} *`, type: 'email', autoComplete: 'email', hint: t('site.reg.emailHelp') },
    { key: 'phone', id: 'phone', label: t('reg.phone'), type: 'tel', autoComplete: 'tel' },
  ];

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        setTouched({ firstName: true, lastName: true, email: true });
        setPhotoMissing(photo === null);
        if (Object.keys(problems).length === 0 && photo !== null) onContinue();
      }}
    >
      <h2 className="text-2xl font-bold text-brand-text">{t('site.reg.who')}</h2>
      <p className="text-sm text-muted">{t('site.reg.required')}</p>
      {fields.map((field) => (
        <Field key={field.key} label={field.label} htmlFor={field.id} hint={field.hint} error={message(field.key)}>
          <Input
            id={field.id}
            type={field.type}
            autoComplete={field.autoComplete}
            aria-invalid={Boolean(message(field.key))}
            value={person[field.key]}
            onChange={(e) => onChange({ ...person, [field.key]: e.target.value })}
            onBlur={() => setTouched((current) => ({ ...current, [field.key]: person[field.key] !== '' }))}
          />
        </Field>
      ))}
      <PhotoField photo={photo} onPhoto={(value) => { setPhotoMissing(false); onPhoto(value); }} missing={photoMissing} />
      <Button type="submit" size="lg" className="w-full">{t('site.reg.continue')}</Button>
    </form>
  );
}
