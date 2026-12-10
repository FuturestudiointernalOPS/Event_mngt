import { useI18n } from '@/app/providers/I18nProvider';
import { Field, Select } from '@/components/ui/field';

const SHAPES = ['0rem', '0.375rem', '0.625rem', '1rem'] as const;

/** A choice in plain words instead of a CSS length to type. A custom value is kept. */
export function RadiusSelect({ value, onChange }: { value: string | null; onChange: (value: string | null) => void }): JSX.Element {
  const { t } = useI18n();
  const current = value ?? '0.625rem';
  const custom = !(SHAPES as readonly string[]).includes(current);

  return (
    <Field label={t('ux.radius')} htmlFor="borderRadius">
      <Select id="borderRadius" value={current} onChange={(event) => onChange(event.target.value)}>
        {SHAPES.map((shape) => (
          <option key={shape} value={shape}>
            {t(`ux.radius.${shape}`)}
          </option>
        ))}
        {custom ? <option value={current}>{`${t('ux.radius.custom')} (${current})`}</option> : null}
      </Select>
    </Field>
  );
}
