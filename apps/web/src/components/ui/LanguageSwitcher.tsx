import { useI18n } from '@/app/providers/I18nProvider';
import { cn } from '@/lib/cn';

const LANGUAGES = [
  { code: 'fr', label: 'FR', name: 'Français' },
  { code: 'en', label: 'EN', name: 'English' },
] as const;

/** Two quiet text buttons; a white pill glides under the active one. */
export function LanguageSwitcher({ className }: { className?: string }): JSX.Element {
  const { locale, setLocale } = useI18n();
  const index = locale === 'en' ? 1 : 0;
  return (
    <div role="group" aria-label="Language" className={cn('relative flex items-center rounded-full bg-primary-soft p-0.5', className)}>
      <span
        aria-hidden="true"
        className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-brand-surface shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          type="button"
          lang={lang.code}
          title={lang.name}
          aria-pressed={locale === lang.code}
          onClick={() => setLocale(lang.code)}
          className={cn(
            'relative z-10 w-9 rounded-full py-1 text-xs font-semibold transition-colors duration-200 active:scale-95',
            locale === lang.code ? 'text-brand-text' : 'text-muted hover:text-brand-text',
          )}
        >
          {lang.label}
        </button>
      ))}
    </div>
  );
}
