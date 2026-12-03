import { useI18n } from '@/app/providers/I18nProvider';
import { cn } from '@/lib/cn';

const STEPS = [1, 2, 3] as const;

/** Where the visitor is in the registration, in words and not only in colour. */
export function StepIndicator({ current }: { current: 1 | 2 | 3 }): JSX.Element {
  const { t } = useI18n();
  return (
    <ol className="grid grid-cols-3 gap-2 text-sm font-semibold">
      {STEPS.map((step) => (
        <li
          key={step}
          aria-current={step === current ? 'step' : undefined}
          className={cn('border-t-4 pt-2', step <= current ? 'border-brand-primary text-brand-text' : 'border-line-strong text-muted')}
        >
          {step}. {t(`site.reg.step${step}`)}
        </li>
      ))}
    </ol>
  );
}
