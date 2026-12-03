import type { PublicRegistrationField, RegistrationAnswerValue } from '@event-platform/shared';
import { Field, Input, Select } from '@/components/ui/field';

type Answer = RegistrationAnswerValue;

const INPUT_TYPES: Record<string, string> = {
  EMAIL: 'email',
  PHONE: 'tel',
  NUMBER: 'number',
  DATE: 'date',
  URL: 'url',
};

function Problem({ message }: { message?: string }): JSX.Element | null {
  return message ? <p role="alert" className="text-sm font-medium text-danger">{message}</p> : null;
}

/** One question of the organiser's form, rendered according to its type. */
export function FieldControl({
  field,
  value,
  error,
  onChange,
}: {
  field: PublicRegistrationField;
  value: Answer | undefined;
  error?: string;
  onChange: (value: Answer) => void;
}): JSX.Element {
  const id = `f-${field.key}`;
  const label = `${field.label}${field.required ? ' *' : ''}`;
  const options = field.options ?? [];

  if (field.type === 'CHECKBOX') {
    return (
      <div className="space-y-1">
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          {label}
        </label>
        {field.helpText ? <p className="text-sm text-muted">{field.helpText}</p> : null}
        <Problem message={error} />
      </div>
    );
  }

  if (field.type === 'MULTI_SELECT') {
    const selected = Array.isArray(value) ? value : [];
    return (
      <fieldset className="space-y-1">
        <legend className="text-sm font-semibold">{label}</legend>
        {options.map((option) => (
          <label key={option.value} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={selected.includes(option.value)}
              onChange={(e) =>
                onChange(e.target.checked ? [...selected, option.value] : selected.filter((entry) => entry !== option.value))
              }
            />
            {option.label}
          </label>
        ))}
        <Problem message={error} />
      </fieldset>
    );
  }

  return (
    <Field label={label} htmlFor={id} error={error} hint={field.helpText ?? undefined}>
      {field.type === 'SELECT' ? (
        <Select id={id} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="" />
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </Select>
      ) : field.type === 'TEXTAREA' ? (
        <textarea
          id={id}
          rows={4}
          className="w-full rounded-brand border border-control bg-brand-surface px-3.5 py-3"
          placeholder={field.placeholder ?? undefined}
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={INPUT_TYPES[field.type] ?? 'text'}
          placeholder={field.placeholder ?? undefined}
          value={(value as string | number | undefined) ?? ''}
          onChange={(e) => onChange(field.type === 'NUMBER' ? Number(e.target.value) : e.target.value)}
        />
      )}
    </Field>
  );
}
