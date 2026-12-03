import { paths } from '@/lib/paths';
import { BadgeCard } from '@/features/participant/components/BadgeCard';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { RegistrationAnswerValue, RegistrationReceipt } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { Button, LinkButton, TextLink } from '@/components/ui/button';
import { Field, Select } from '@/components/ui/field';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { ApiRequestError } from '@/services/api-client';
import { eventsApi } from '@/services/events.api';
import { publicApi } from '@/services/public.api';
import { FieldControl } from '../components/FieldControl';
import { PersonStep } from '../components/PersonStep';
import { StepIndicator } from '../components/StepIndicator';

type Answer = RegistrationAnswerValue;

/**
 * Public registration in three steps: the person, the organiser's form with its consents,
 * then the receipt.
 *
 * The form is a versioned document and consent is versioned with it, so a registrant always
 * sees exactly what they accepted. Server-side validation is authoritative; the field errors
 * it returns are shown next to each control.
 */
export default function EventRegistrationPage(): JSX.Element {
  const { eventSlug = '' } = useParams<{ eventSlug: string }>();
  const { t } = useI18n();
  const context = useQuery({ queryKey: queryKeys.publicEvent(eventSlug), queryFn: () => eventsApi.publicContext(eventSlug), retry: false });
  const form = useQuery({ queryKey: ['registration-form', eventSlug], queryFn: () => publicApi.form(eventSlug), retry: false });

  const [step, setStep] = useState<1 | 2>(1);
  const [categoryKey, setCategoryKey] = useState('');
  const [person, setPerson] = useState({ firstName: '', lastName: '', email: '', phone: '' });
  // Kept in the browser only: it is drawn on the badge and never sent to the server.
  const [photo, setPhoto] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<RegistrationReceipt | null>(null);
  // One key per form instance: a double click or a retry after a timeout cannot register twice.
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  if (context.isLoading || form.isLoading) return <LoadingState label={t('common.loading')} />;
  if (context.data && form.isError) {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-8">
        <ErrorState title={context.data.event.name} message={t('state.unavailable')} />
        <LinkButton to={paths.publicEvent(eventSlug)} variant="outline">{t('site.event.back')}</LinkButton>
        <LinkButton to={paths.signUps}>{t('signup.title')}</LinkButton>
      </div>
    );
  }
  if (context.isError || form.isError || !context.data || !form.data) {
    return <div className="mx-auto max-w-lg p-8"><ErrorState title={t('notFound.title')} message={errorMessage(form.error ?? context.error, t('notFound.body'))} /></div>;
  }

  const { organization, branding } = context.data;
  const data = form.data;
  const fields = data.form?.fields ?? [];

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    setErrors({});
    try {
      setReceipt(
        await publicApi.register(
          eventSlug,
          {
            firstName: person.firstName,
            lastName: person.lastName,
            email: person.email,
            phone: person.phone || undefined,
            categoryKey: categoryKey || undefined,
            answers: Object.entries(answers)
              .filter(([, value]) => value !== '' && value !== undefined)
              .map(([fieldKey, value]) => ({ fieldKey, value })),
            consents: data.consentDocuments
              .filter((document) => consents[document.key])
              .map((document) => ({ key: document.key, version: document.version, accepted: true as const })),
          },
          idempotencyKey,
        ),
      );
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 'invalid_answers') {
        setErrors((error.details as { fields?: Record<string, string> } | undefined)?.fields ?? {});
      }
      const already = error instanceof ApiRequestError && error.code === 'duplicate_registration';
      setFailure(already ? t('reg.alreadyRegistered') : errorMessage(error, t('common.error')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemeProvider value={{ organization, branding }}>
      <div className="min-h-screen bg-brand-background">
        <header className="border-b border-line bg-brand-surface">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
            <BrandLogo />
            <TextLink to={paths.publicEvent(eventSlug)} className="text-sm">{t('site.event.back')}</TextLink>
          </div>
        </header>
        <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
          <h1 className="text-3xl font-bold tracking-tight text-brand-text">{data.event.name}</h1>

          {!receipt && !data.window.isOpen ? (
            <p role="alert" className="rounded-brand bg-warning-soft p-4 text-warning-text">{t('reg.closed')}</p>
          ) : (
            <>
              <StepIndicator current={receipt ? 3 : step} />
              <div className="rounded-card border border-line bg-brand-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
                {receipt ? (
                  <div role="status" className="space-y-4">
                    <p className="text-2xl font-bold text-brand-text">
                      {receipt.requiresApproval ? t('reg.donePending') : t('reg.doneConfirmed')}
                    </p>
                    <p className="rounded-brand border-2 border-dashed border-line-strong p-4 text-lg font-semibold">{receipt.reference}</p>
                    {receipt.badgeCode ? (
                      <>
                        <BadgeCard
                          autoDownload
                          photo={photo}
                          payload={receipt.badgeCode}
                          reference={receipt.reference}
                          eventName={data.event.name}
                          name={`${person.firstName} ${person.lastName}`}
                          category={data.categories.find((c) => c.key === categoryKey)?.name ?? null}
                        />
                        <p className="text-center text-sm text-muted">{t('badge.keep')}</p>
                      </>
                    ) : (
                      <p className="text-sm text-muted">{t('badge.afterApproval')}</p>
                    )}
                    <LinkButton to={paths.publicEvent(eventSlug)} variant="outline">{t('site.event.back')}</LinkButton>
                  </div>
                ) : step === 1 ? (
                  <PersonStep person={person} onChange={setPerson} photo={photo} onPhoto={setPhoto} onContinue={() => setStep(2)} />
                ) : (
                  <form className="space-y-5" onSubmit={(e) => void submit(e)} noValidate>
                    <h2 className="text-2xl font-bold text-brand-text">{t('site.reg.participation')}</h2>
                    {data.categories.length > 0 ? (
                      <Field label={t('reg.category')} htmlFor="category">
                        <Select id="category" value={categoryKey} onChange={(e) => setCategoryKey(e.target.value)}>
                          <option value="" />
                          {data.categories.map((category) => (
                            <option key={category.key} value={category.key}>{category.name}</option>
                          ))}
                        </Select>
                      </Field>
                    ) : null}

                    {fields.map((field) => (
                      <FieldControl
                        key={field.key}
                        field={field}
                        value={answers[field.key]}
                        error={errors[field.key]}
                        onChange={(value) => setAnswers({ ...answers, [field.key]: value })}
                      />
                    ))}

                    {data.consentDocuments.map((document) => (
                      <div key={document.key} className="rounded-brand bg-brand-background p-4 text-sm">
                        <p className="font-semibold">{document.title}</p>
                        <p className="mt-1 whitespace-pre-line">{document.body}</p>
                        <label className="mt-3 flex items-start gap-3 font-semibold">
                          <input
                            type="checkbox"
                            className="mt-0.5 h-5 w-5"
                            required={document.required}
                            checked={consents[document.key] ?? false}
                            onChange={(e) => setConsents({ ...consents, [document.key]: e.target.checked })}
                          />
                          {t('reg.consentLabel')}{document.required ? ' *' : ''}
                        </label>
                      </div>
                    ))}

                    {failure ? <p role="alert" className="rounded-brand bg-danger-soft p-3 text-sm text-danger">{failure}</p> : null}
                    <div className="flex flex-wrap gap-3">
                      <Button variant="outline" size="lg" onClick={() => setStep(1)}>{t('common.back')}</Button>
                      <Button type="submit" size="lg" className="flex-1" disabled={busy}>
                        {busy ? t('common.saving') : t('public.register')}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
              {receipt ? null : <p className="text-sm text-muted">{t('site.reg.kept')}</p>}
            </>
          )}
        </main>
      </div>
    </ThemeProvider>
  );
}
