import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Button, LinkButton, TextLink } from '@/components/ui/button';
import { landingFor } from '@/features/auth/landing';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { preferredSeat } from '@/features/check-in/staff-access';
import { paths } from '@/lib/paths';
import { authApi } from '@/services/auth.api';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { PageHeader } from '@/components/ui/section';
import { ForbiddenState, LoadingState } from '@/components/ui/states';
import { Tabs } from '@/components/ui/Tabs';
import { useSessionStore } from '@/stores/session.store';
import { OrganizationsView } from '../components/OrganizationsView';
import { UsersView } from '../components/UsersView';
import { PlatformAccessView } from '../components/PlatformAccessView';
import { PlatformAuditView } from '../components/PlatformAuditView';
import { PlatformDashboardView } from '../components/PlatformDashboardView';
import { PlatformEventsView } from '../components/PlatformEventsView';
import { PlatformHealthView } from '../components/PlatformHealthView';

const TABS = ['dashboard', 'orgs', 'events', 'users', 'audit', 'access', 'health'] as const;
type Tab = (typeof TABS)[number];

/** How each tab is named in the address. */
const TAB_NAMES: Record<Tab, string> = {
  dashboard: 'tableau-de-bord',
  orgs: 'organisations',
  events: 'evenements',
  users: 'utilisateurs',
  audit: 'journal',
  access: 'acces',
  health: 'sante',
};

/**
 * Platform console for Future Studio: a general dashboard across every organisation, the
 * organisation list with creation and suspension, the global audit log, and who has access
 * where. Every call is independently authorised by the API; the screen only makes it usable.
 */
export default function PlatformAdminPage(): JSX.Element {
  const { t } = useI18n();
  const user = useSessionStore((state) => state.user);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const seat = useSessionStore((state) => preferredSeat(state.memberships)?.organizationSlug);
  const logout = useMutation({
    mutationFn: () => authApi.logout(),
    meta: { silent: true },
    onSuccess: () => navigate(paths.login, { replace: true }),
  });
  const requested = params.get('onglet');
  const tab: Tab = TABS.find((key) => TAB_NAMES[key] === requested) ?? 'dashboard';

  if (!user) return <LoadingState label={t('common.loading')} />;
  if (user.isPlatformAdmin !== true) {
    // Another account is signed in: say so, and offer its own space or a change of account.
    return (
      <main className="mx-auto max-w-xl space-y-4 p-8">
        <ForbiddenState title={t('platform.forbidden')} message={t('platform.forbiddenBody')} />
        <p className="text-sm text-muted">{t('auth.alreadyIn', { email: user.email })}</p>
        <div className="flex flex-wrap gap-2">
          <LinkButton to={landingFor(seat, false)}>{t('site.nav.mySpace')}</LinkButton>
          <SignOutButton variant="outline" label={t('auth.switch')} />
        </div>
      </main>
    );
  }

  const labels: Record<Tab, string> = {
    dashboard: t('plat.tab.dashboard'),
    orgs: t('plat.tab.orgs'),
    events: t('plat.tab.events'),
    users: t('plat.tab.users'),
    audit: t('plat.tab.audit'),
    access: t('plat.tab.access'),
    health: t('health.tab'),
  };

  return (
    <div className="min-h-screen bg-brand-background">
      <header className="bg-night text-white">
        <div className="mx-auto max-w-6xl px-4 pt-3 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-display text-lg font-bold">{t('plat.console')}</span>
            <div className="flex flex-wrap items-center gap-3 rounded-full bg-brand-surface px-3 py-1">
              <LanguageSwitcher />
              <ThemeToggle />
              {seat ? <TextLink to={paths.workspace(seat)} className="text-sm">{t('plat.mySpace')}</TextLink> : null}
              <TextLink to={paths.home} className="text-sm">{t('plat.viewSite')}</TextLink>
              <Button variant="ghost" size="sm" onClick={() => logout.mutate()} disabled={logout.isPending}>{t('nav.signOut')}</Button>
            </div>
          </div>
          <Tabs
            tone="night"
            className="mt-2"
            ariaLabel={t('plat.console')}
            value={tab}
            onChange={(key) => setParams(key === 'dashboard' ? {} : { onglet: TAB_NAMES[key as Tab] })}
            items={TABS.map((key) => ({ key, label: labels[key] }))}
          />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-8">
        <PageHeader title={labels[tab]} subtitle={t('plat.sub')} />

        {tab === 'dashboard' ? <PlatformDashboardView /> : null}
        {tab === 'orgs' ? <OrganizationsView /> : null}
        {tab === 'events' ? <PlatformEventsView /> : null}
        {tab === 'users' ? <UsersView /> : null}
        {tab === 'audit' ? <PlatformAuditView /> : null}
        {tab === 'access' ? <PlatformAccessView /> : null}
        {tab === 'health' ? <PlatformHealthView /> : null}
      </main>
    </div>
  );
}
