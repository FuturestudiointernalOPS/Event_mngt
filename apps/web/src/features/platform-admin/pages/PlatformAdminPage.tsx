import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { PageHeader } from '@/components/ui/section';
import { ForbiddenState, LoadingState } from '@/components/ui/states';
import { cn } from '@/lib/cn';
import { useSessionStore } from '@/stores/session.store';
import { OrganizationsView } from '../components/OrganizationsView';
import { PlatformAccessView } from '../components/PlatformAccessView';
import { PlatformAuditView } from '../components/PlatformAuditView';
import { PlatformDashboardView } from '../components/PlatformDashboardView';

const TABS = ['dashboard', 'orgs', 'audit', 'access'] as const;
type Tab = (typeof TABS)[number];

/**
 * Platform console for Future Studio: a general dashboard across every organisation, the
 * organisation list with creation and suspension, the global audit log, and who has access
 * where. Every call is independently authorised by the API; the screen only makes it usable.
 */
export default function PlatformAdminPage(): JSX.Element {
  const { t } = useI18n();
  const user = useSessionStore((state) => state.user);
  const memberships = useSessionStore((state) => state.memberships);
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: Tab = (TABS as readonly string[]).includes(requested ?? '') ? (requested as Tab) : 'dashboard';

  if (!user) return <LoadingState label={t('common.loading')} />;
  if (user.isPlatformAdmin !== true) {
    return <ForbiddenState title={t('platform.forbidden')} message={t('platform.forbiddenBody')} />;
  }

  const first = memberships[0];
  const labels: Record<Tab, string> = {
    dashboard: t('plat.tab.dashboard'),
    orgs: t('plat.tab.orgs'),
    audit: t('plat.tab.audit'),
    access: t('plat.tab.access'),
  };

  return (
    <div className="min-h-screen bg-brand-background">
      <header className="border-b border-line bg-brand-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-6 py-3">
          <span className="text-sm font-semibold tracking-tight text-brand-link">Event Platform</span>
          <div className="flex items-center gap-3">
            {first ? (
              <Link to={`/workspace/${first.organizationSlug}`} className="text-sm text-muted hover:text-brand-text hover:underline">
                {t('plat.back')}
              </Link>
            ) : null}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <PageHeader title={t('plat.console')} subtitle={t('plat.sub')} />

        <nav aria-label={t('plat.console')} className="overflow-x-auto">
          <ul className="flex gap-1 border-b border-line">
            {TABS.map((key) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => setParams(key === 'dashboard' ? {} : { tab: key })}
                  aria-current={tab === key ? 'page' : undefined}
                  className={cn(
                    'whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition',
                    tab === key ? 'border-brand-primary font-semibold text-brand-text' : 'border-transparent text-muted hover:border-line-strong hover:text-brand-text',
                  )}
                >
                  {labels[key]}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {tab === 'dashboard' ? <PlatformDashboardView /> : null}
        {tab === 'orgs' ? <OrganizationsView /> : null}
        {tab === 'audit' ? <PlatformAuditView /> : null}
        {tab === 'access' ? <PlatformAccessView /> : null}
      </main>
    </div>
  );
}
