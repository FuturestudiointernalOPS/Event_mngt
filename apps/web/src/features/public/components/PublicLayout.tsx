import { paths } from '@/lib/paths';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMySpace, useSessionKnown } from '@/features/auth/landing';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { useI18n } from '@/app/providers/I18nProvider';
import { LinkButton, TextLink } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

/** Header and footer of the platform's own public pages (home and catalogue). */
export function PublicLayout({ children }: { children: ReactNode }): JSX.Element {
  const { t } = useI18n();
  const mySpace = useMySpace();
  // Until the session is known, neither "sign in" nor "my space": nothing that appears then vanishes.
  const known = useSessionKnown();
  return (
    <div className="flex min-h-screen flex-col bg-brand-background">
      <header className="border-b border-line bg-brand-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Link to="/" className="font-display text-lg font-bold text-brand-text">{t('app.name')}</Link>
          <nav aria-label={t('app.name')} className="flex flex-wrap items-center gap-4 text-sm">
            <TextLink to={paths.catalog}>{t('site.nav.events')}</TextLink>
            <TextLink to={paths.signUps}>{t('signup.title')}</TextLink>
            {known ? (mySpace ? <SignOutButton /> : <TextLink to={paths.login}>{t('auth.signIn')}</TextLink>) : null}
            <LanguageSwitcher />
            <ThemeToggle />
            {known ? (
              <LinkButton to={mySpace ?? paths.createAccount} size="sm">{t(mySpace ? 'site.nav.mySpace' : 'site.nav.createSpace')}</LinkButton>
            ) : (
              <span aria-hidden="true" className="h-9 w-28 animate-pulse rounded-brand bg-surface-container" />
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-brand-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 py-6 text-sm text-muted md:px-6">
          <span>{t('app.name')}</span>
          <span className="flex gap-4">
            <TextLink to={paths.catalog} muted>{t('site.nav.events')}</TextLink>
            {known ? <TextLink to={mySpace ?? paths.login} muted>{t(mySpace ? 'site.nav.mySpace' : 'auth.signIn')}</TextLink> : null}
          </span>
        </div>
      </footer>
    </div>
  );
}
