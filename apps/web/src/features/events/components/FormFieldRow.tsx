import { useState } from 'react';
import type { RegistrationFieldInput, RegistrationFieldType } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { CHOICE_TYPES, FIELD_TYPES, optionsFrom } from '../form-fields';

/** One question of the form, edited in place. Its key never changes: answers refer to it. */
export function FormFieldRow({ field, onChange, onRemove }: {
  field: RegistrationFieldInput;
  onChange: (next: RegistrationFieldInput) => void;
  onRemove: () => void;
}): JSX.Element {
  const { t } = useI18n();
  const [options, setOptions] = useState(field.options?.map((option) => option.label).join(', ') ?? '');
  const isChoice = CHOICE_TYPES.includes(field.type);
  const named = (what: string): string => `${what} (${field.key})`;

  function changeType(type: RegistrationFieldType): void {
    onChange({ ...field, type, options: CHOICE_TYPES.includes(type) ? optionsFrom(options) : undefined });
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-48 flex-1">
        <Input aria-label={named(t('setup.label'))} value={field.label} onChange={(e) => onChange({ ...field, label: e.target.value })} />
      </div>
      <Select aria-label={named(t('setup.type'))} className="w-40" value={field.type} onChange={(e) => changeType(e.target.value as RegistrationFieldType)}>
        {FIELD_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
      </Select>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={field.required} onChange={(e) => onChange({ ...field, required: e.target.checked })} />
        {t('common.required')}
      </label>
      <Button size="sm" variant="ghost" onClick={onRemove}>{t('team.remove')}</Button>
      {isChoice ? (
        <div className="w-full">
          <Input
            aria-label={named(t('setup.options'))}
            placeholder={t('setup.optionsHint')}
            value={options}
            onChange={(e) => {
              setOptions(e.target.value);
              onChange({ ...field, options: optionsFrom(e.target.value) });
            }}
          />
        </div>
      ) : null}
    </li>
  );
}
