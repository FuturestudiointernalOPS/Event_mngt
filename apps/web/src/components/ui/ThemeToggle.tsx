import { useRef } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { runThemeTransition } from '@/lib/theme-transition';
import { useThemeMode } from '@/stores/theme-mode.store';
import { cn } from '@/lib/cn';

const ICON = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

/** Sun / moon button: the icons swap with a turn, the page with a circular reveal. */
export function ThemeToggle({ className }: { className?: string }): JSX.Element {
  const { t } = useI18n();
  const { mode, toggle } = useThemeMode();
  const button = useRef<HTMLButtonElement>(null);
  const dark = mode === 'dark';
  const label = dark ? t('theme.switchToLight') : t('theme.switchToDark');

  function onClick(): void {
    const rect = button.current?.getBoundingClientRect();
    runThemeTransition(toggle, {
      x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
      y: rect ? rect.top + rect.height / 2 : 0,
    });
  }

  return (
    <button
      ref={button}
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={dark}
      className={cn(
        'relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-brand text-muted transition-colors hover:bg-primary-soft hover:text-brand-text active:scale-90',
        className,
      )}
    >
      <svg
        {...ICON}
        className={cn(
          'absolute h-[18px] w-[18px] transition-all duration-500 ease-out',
          dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0',
        )}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        {...ICON}
        className={cn(
          'absolute h-[18px] w-[18px] transition-all duration-500 ease-out',
          dark ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}
