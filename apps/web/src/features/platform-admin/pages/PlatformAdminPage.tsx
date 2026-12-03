import { useSearchParams } from 'react-router-dom';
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
  const requested = params.get('onglet');
  const tab: Tab = TABS.find((key) => TAB_NAMES[key] === requested) ?? 'dashboard';

  if (!user) return <LoadingState label={t('common.loading')} />;
  if (user.isPlatformAdmin !== true) {
    return <ForbiddenState title={t('platform.forbidden')} message={t('platform.forbiddenBody')} />;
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
            <div className="flex items-center gap-2 rounded-full bg-brand-surface px-2 py-1">
              <LanguageSwitcher />
              <ThemeToggle />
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
