import { paths } from '@/lib/paths';
import { notify } from '@/stores/feedback.store';
import {
  createEventRequestSchema,
  eventFormatSchema,
  eventVisibilitySchema,
  type EventFormat,
  type EventVisibility,
} from '@event-platform/shared';
import { useCallback, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { TimeZoneInput, localTimeZone } from '@/components/ui/TimeZoneInput';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { ImagePicker } from '@/components/ui/ImagePicker';
import { eventAdminApi } from '@/services/event-admin.api';
import { ApiRequestError } from '@/services/api-client';
import { datetimeLocalToIso } from '@/lib/date';
import { eventsApi } from '@/services/events.api';

interface FormValues {
  name: string;
  slug: string;
  format: EventFormat;
  visibility: EventVisibility;
  timeZone: string;
  startsAt: string;
  endsAt: string;
  venueName: string;
  meetingUrl: string;
  description: string;
}

export default function EventCreatePage(): JSX.Element {
  const { slug = '' } = useParams<{ slug: string }>();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [banner, setBanner] = useState<File | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    defaultValues: {
      name: '',
      slug: '',
      format: 'IN_PERSON',
      visibility: 'PRIVATE',
      timeZone: localTimeZone(),
      startsAt: '',
      endsAt: '',
      venueName: '',
      meetingUrl: '',
      description: '',
    },
  });

  const leaving = useRef(false);
  const dirty = isDirty || banner !== null;
  const unsaved = useCallback(() => dirty && !leaving.current, [dirty]);
  const visibility = watch('visibility');

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);

    const startsAt = datetimeLocalToIso(values.startsAt);
    const endsAt = datetimeLocalToIso(values.endsAt);
    const problems: string[] = [];
    const fail = (field: keyof FormValues, message: string): void => {
      setError(field, { type: 'validate', message });
      problems.push(message);
    };

    if (startsAt === null) fail('startsAt', t('form.dateInvalid'));
    if (endsAt === null) fail('endsAt', t('form.dateInvalid'));
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      fail('endsAt', t('form.endBeforeStart'));
    }
    if (values.name.trim().length < 3) fail('name', t('form.nameShort'));

    // The shared schema stays the authority: the same rules apply as on the server.
    const parsed = createEventRequestSchema.safeParse({
      name: values.name,
      slug: values.slug ? values.slug : undefined,
      format: values.format,
      visibility: values.visibility,
      timeZone: values.timeZone,
      startsAt: startsAt ?? '',
      endsAt: endsAt ?? '',
      venueName: values.venueName ? values.venueName : undefined,
      description: values.description ? values.description : undefined,
      meetingUrl: values.format !== 'IN_PERSON' && values.meetingUrl ? values.meetingUrl : undefined,
    });

    if (!parsed.success && parsed.error.issues.some((issue) => issue.path[0] === 'meetingUrl')) {
      fail('meetingUrl', t('form.linkInvalid'));
    }
    if (!parsed.success && values.slug && parsed.error.issues.some((issue) => issue.path[0] === 'slug')) {
      fail('slug', t('form.slugInvalid'));
    }
    if (problems.length > 0 || !parsed.success) {
      // Repeated next to the button: the faulty field may be scrolled out of sight.
      setFailure([t('form.fixErrors'), ...new Set(problems)].join(' '));
      return;
    }

    try {
      const created = await eventsApi.create(slug, parsed.data);
      if (banner) {
        try {
          await eventAdminApi.uploadBanner(slug, created.id, banner);
        } catch {
          // The event exists; the banner can be added from its page.
          notify(t('image.uploadFailed'), 'error');
        }
      }
      notify(t('ux.eventCreated'));
      leaving.current = true;
      navigate(paths.event(slug, created.slug));
    } catch (error) {
      setFailure(error instanceof ApiRequestError ? error.message : t('common.error'));
    }
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight text-brand-text">{t('events.new')}</h1>

      <UnsavedChangesGuard when={unsaved} />
      <form className="space-y-5" onSubmit={onSubmit} noValidate>
        <fieldset className="space-y-4 rounded-card border border-line bg-brand-surface p-5 sm:p-6">
        <legend className="px-2 font-display text-lg font-bold">{t('create.essentials')}</legend>
        <Field label={t('events.name')} htmlFor="name" error={errors.name?.message}>
          <Input id="name" {...register('name', { required: t('common.required') })} />
        </Field>

        <Field
          label={t('events.slug')}
          htmlFor="slug"
          hint="innovation-village-2026"
          error={errors.slug?.message}
        >
          <Input id="slug" placeholder="innovation-village-2026" autoComplete="off" {...register('slug')} />
        </Field>

        </fieldset>
        <fieldset className="space-y-4 rounded-card border border-line bg-brand-surface p-5 sm:p-6">
        <legend className="px-2 font-display text-lg font-bold">{t('create.where')}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('events.format')} htmlFor="format">
            <Select id="format" {...register('format')}>
              {eventFormatSchema.options.map((option) => (
                <option key={option} value={option}>
                  {t(`ux.format.${option}`)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label={t('events.visibility')} htmlFor="visibility" hint={t(`ux.visibilityHint.${visibility}`)}>
            <Select id="visibility" {...register('visibility')}>
              {eventVisibilitySchema.options.map((option) => (
                <option key={option} value={option}>
                  {t(`ux.visibility.${option}`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label={t('events.timeZone')} htmlFor="timeZone" hint={t('ux.timeZoneHint')}>
          <TimeZoneInput id="timeZone" {...register('timeZone')} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('events.startsAt')} htmlFor="startsAt" error={errors.startsAt?.message}>
            <Input
              id="startsAt"
              type="datetime-local"
              max="9999-12-31T23:59"
              {...register('startsAt', { required: t('common.required') })}
            />
          </Field>

          <Field label={t('events.endsAt')} htmlFor="endsAt" error={errors.endsAt?.message}>
            <Input
              id="endsAt"
              type="datetime-local"
              // The picker greys out anything before the chosen start.
              min={watch('startsAt') || undefined}
              max="9999-12-31T23:59"
              {...register('endsAt', { required: t('common.required') })}
            />
          </Field>
        </div>

        <Field label={t('events.venue')} htmlFor="venueName">
          <Input id="venueName" {...register('venueName')} />
        </Field>
        {watch('format') !== 'IN_PERSON' ? (
          <Field label={t('event.meetingUrl')} htmlFor="meetingUrl" hint={t('event.meetingUrlHint')} error={errors.meetingUrl?.message}>
            <Input id="meetingUrl" inputMode="url" placeholder="https://meet.google.com/…" {...register('meetingUrl')} />
          </Field>
        ) : null}
        </fieldset>
        <fieldset className="space-y-4 rounded-card border border-line bg-brand-surface p-5 sm:p-6">
        <legend className="px-2 font-display text-lg font-bold">{t('create.presentation')}</legend>
        <ImagePicker shape="wide" label={t('image.eventBanner')} hint={t('image.eventBannerHint')} onSelect={setBanner} />


        <div className="space-y-1">
          <label htmlFor="description" className="block text-sm font-medium text-brand-text">
            {t('public.details')}
          </label>
          <textarea
            id="description"
            rows={4}
            className="w-full rounded-brand border border-line-strong bg-brand-surface px-3 py-2 text-sm"
            {...register('description')}
          />
        </div>

        </fieldset>

        {failure ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {failure}
          </p>
        ) : null}

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('events.creating') : t('events.create')}
        </Button>
      </form>
    </div>
  );
}
