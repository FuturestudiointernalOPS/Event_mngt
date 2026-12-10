import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { RegistrationFieldInput, RegistrationFieldType } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Pill, Section } from '@/components/ui/section';
import { LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { eventAdminApi } from '@/services/event-admin.api';
import { FormFieldRow } from '../components/FormFieldRow';
import { CHOICE_TYPES, FIELD_TYPES, fieldKey, optionsFrom } from '../form-fields';
import type { EventOutletContext } from '../pages/EventLayout';

const EMPTY_FIELD = { label: '', type: 'TEXT' as RegistrationFieldType, required: false, options: '' };

/**
 * The registration form's fields. The form is saved as one document, so its version number
 * moves with the fields it contains. Several fields can be added to the list first; one button then
 * saves them all, including the one still being typed.
 */
export default function RegistrationSetupTab(): JSX.Element {
  const { slug: workspaceSlug, eventId, can } = useOutletContext<EventOutletContext>();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const canForm = can('registrations.manage_form');
  const [error, setError] = useState<string | null>(null);

  const form = useQuery({ queryKey: ['registration-form', workspaceSlug, eventId], queryFn: () => eventAdminApi.registrationForm(workspaceSlug, eventId) });

  const [draftFields, setDraftFields] = useState<RegistrationFieldInput[] | null>(null);
  const [field, setField] = useState(EMPTY_FIELD);

  useEffect(() => {
    if (form.data && draftFields === null) {
      setDraftFields(form.data.fields.map(({ key, label, type, required, sortOrder, placeholder, helpText, options }) => ({
        key, label, type, required, sortOrder, placeholder: placeholder ?? undefined, helpText: helpText ?? undefined, options: options ?? undefined,
      })));
    }
  }, [form.data, draftFields]);

  /** Moves the field being typed into the list; nothing is sent until the form is saved. */
  function addField(): void {
    const next = fieldsToSave();
    if (next.length === (draftFields ?? []).length) return;
    if (new Set(next.map((entry) => entry.key)).size !== next.length) {
      setError(t('setup.duplicate'));
      return;
    }
    setDraftFields(next);
    setField(EMPTY_FIELD);
    setError(null);
  }

  /** The listed fields, followed by the one being typed if it has a label. */
  function fieldsToSave(): RegistrationFieldInput[] {
    const listed = draftFields ?? [];
    const key = fieldKey(field.label);
    if (!key) return listed;
    const options = CHOICE_TYPES.includes(field.type) ? optionsFrom(field.options) : undefined;
    return [...listed, { key, label: field.label, type: field.type, required: field.required, sortOrder: listed.length + 1, options }];
  }

  const saveForm = useMutation({
    mutationFn: () => eventAdminApi.saveRegistrationForm(workspaceSlug, eventId, {
      title: form.data?.title ?? t('setup.fields'),
      description: form.data?.description ?? undefined,
      fields: fieldsToSave(),
    }),
    onSuccess: (data) => {
      setDraftFields(null);
      setField(EMPTY_FIELD);
      queryClient.setQueryData(['registration-form', workspaceSlug, eventId], data);
      setError(null);
    },
    onError: (e: unknown) => setError(errorMessage(e, t('common.error'))),
  });

  if (form.isLoading) return <LoadingState label={t('common.loading')} />;

  return (
    <div className="space-y-5">
      {error ? <p role="alert" className="rounded-brand bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}

      <Section title={t('setup.fields')}>
        <ul className="divide-y divide-line">
          {draftFields?.map((entry, index) =>
            canForm ? (
              <FormFieldRow
                key={entry.key}
                field={entry}
                onChange={(next) => setDraftFields(draftFields.map((old, i) => (i === index ? next : old)))}
                onRemove={() => setDraftFields(draftFields.filter((_, i) => i !== index))}
              />
            ) : (
              <li key={entry.key} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                {entry.label} <Pill>{entry.type}</Pill> {entry.required ? <Pill>{t('common.required')}</Pill> : null}
              </li>
            ),
          )}
        </ul>
        {canForm ? (
          <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); addField(); }}>
            <Field label={t('setup.label')} htmlFor="f-label"><Input id="f-label" value={field.label} onChange={(e) => setField({ ...field, label: e.target.value })} /></Field>
            <Field label={t('setup.type')} htmlFor="f-type">
              <Select id="f-type" value={field.type} onChange={(e) => setField({ ...field, type: e.target.value as RegistrationFieldType })}>
                {FIELD_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </Select>
            </Field>
            {CHOICE_TYPES.includes(field.type) ? (
              <Field label={t('setup.options')} htmlFor="f-opts" hint={t('setup.optionsHint')}>
                <Input id="f-opts" required={field.label !== ''} value={field.options} onChange={(e) => setField({ ...field, options: e.target.value })} />
              </Field>
            ) : null}
            <label className="flex items-end gap-2 pb-2 text-sm">
              <input type="checkbox" checked={field.required} onChange={(e) => setField({ ...field, required: e.target.checked })} />
              {t('common.required')}
            </label>
            <div className="flex flex-wrap gap-3 sm:col-span-3">
              <Button type="submit" variant="outline" disabled={!draftFields || !fieldKey(field.label)}>{t('setup.addField')}</Button>
              <Button type="button" onClick={() => saveForm.mutate()} disabled={!draftFields || fieldsToSave().length === 0 || saveForm.isPending}>{t('setup.saveForm')}</Button>
            </div>
          </form>
        ) : null}
      </Section>
    </div>
  );
}
