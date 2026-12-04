import { paths } from '@/lib/paths';
import { Navigate, useLocation } from 'react-router-dom';
import { LinkButton } from '@/components/ui/button';
import { modernAddress } from '@/lib/legacy-paths';
import { useMySpace } from '@/features/auth/landing';
import { useI18n } from '@/app/providers/I18nProvider';

export default function NotFoundPage(): JSX.Element {
  const { t } = useI18n();
  const { pathname, search, hash } = useLocation();
  const mySpace = useMySpace();
  // An address from before the renaming is not lost: it leads to its new form.
  const moved = modernAddress(pathname, search, hash);
  if (moved) return <Navigate to={moved} replace />;

  return (
    <main className="mx-auto max-w-lg space-y-4 p-10 text-center">
      <p aria-hidden="true" className="font-display text-7xl font-bold text-brand-primary">404</p>
      <h1 className="text-2xl font-bold text-brand-text">{t('notFound.title')}</h1>
      <p className="text-muted">{t('notFound.body')}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <LinkButton to={paths.catalog}>{t('site.event.allEvents')}</LinkButton>
        <LinkButton to={mySpace ?? paths.login} variant="outline">{t(mySpace ? 'site.nav.mySpace' : 'auth.signIn')}</LinkButton>
      </div>
    </main>
  );
}
