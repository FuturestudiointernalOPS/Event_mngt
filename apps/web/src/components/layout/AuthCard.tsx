import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

/** Split screen of the account pages, themed with the neutral platform brand. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  const { t } = useI18n();
  return (
    <ThemeProvider value={null}>
      <div className="flex min-h-screen flex-wrap bg-brand-surface">
        <aside className="hidden flex-[1_1_24rem] flex-col justify-between gap-8 bg-night p-12 text-white md:flex">
          <Link to="/" className="font-display text-xl font-bold">{t('app.name')}</Link>
          <p className="font-display text-4xl font-bold leading-tight">{t('site.home.title')}</p>
          <p className="text-sm text-night-text">{t('site.home.noAccount')}</p>
        </aside>
        <main className="flex flex-[1_1_28rem] flex-col px-6 py-4">
          <div className="flex items-center justify-end gap-3">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <div className="m-auto w-full max-w-sm py-10">
            <Link to="/" className="mb-6 block font-display font-bold text-brand-link md:hidden">{t('app.name')}</Link>
            <h1 className="text-3xl font-bold tracking-tight text-brand-text">{title}</h1>
            <div className="mt-6 space-y-4">{children}</div>
          </div>
        </main>
      </div>
    </ThemeProvider>
  );
}
