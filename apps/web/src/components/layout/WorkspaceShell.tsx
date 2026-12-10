import { paths } from '@/lib/paths';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { PageTransition } from '@/components/ui/PageTransition';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { StaffHomePage } from '@/features/check-in/pages/StaffHomePage';
import { Button, LinkButton } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { useI18n } from '@/app/providers/I18nProvider';
import { queryKeys } from '@/lib/query-keys';
import { authApi } from '@/services/auth.api';
import { capabilitiesApi } from '@/features/capabilities/capabilities.api';
import { workspacesApi } from '@/services/workspaces.api';
import { useSessionStore } from '@/stores/session.store';
import type { WorkspaceContext } from '@event-platform/shared';

export interface WorkspaceOutletContext {
  context: WorkspaceContext;
  /** Effective capabilities of the signed-in member. */
  capabilities: string[];
  can: (capabilityKey: string) => boolean;
}

/**
 * Tenant shell. Branding is resolved before this renders, so the user never sees a
 * flash of another organisation's colours.
 */
export function WorkspaceShell(): JSX.Element {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Animate between sections (and between events), not between the tabs of one section.
  const segments = pathname.split('/');
  const sectionKey = segments.slice(0, segments[3] === 'evenements' ? 5 : 4).join('/');
  const { t } = useI18n();
  const isPlatformAdmin = useSessionStore((state) => state.user?.isPlatformAdmin === true);

  const contextQuery = useQuery({
    queryKey: queryKeys.workspaceContext(slug),
    queryFn: () => workspacesApi.context(slug),
    enabled: Boolean(slug),
    retry: false,
  });

  const capabilitiesQuery = useQuery({
    queryKey: queryKeys.selfCapabilities(slug),
    queryFn: () => capabilitiesApi.self(slug),
    enabled: Boolean(slug),
    retry: false,
  });

  const logout = useMutation({
    mutationFn: () => authApi.logout(),
    meta: { silent: true },
    onSuccess: () => navigate(paths.login, { replace: true }),
  });

  if (contextQuery.isLoading || capabilitiesQuery.isLoading) {
    return <LoadingState label={t('common.loading')} />;
  }

  if (contextQuery.isError || !contextQuery.data) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-8 text-center">
        <ErrorState
          title={t('common.error')}
          message={t('workspace.unavailable')}
          onRetry={() => void contextQuery.refetch()}
          retryLabel={t('common.retry')}
        />
        <LinkButton to={paths.home} variant="outline">{t('workspace.leave')}</LinkButton>
      </div>
    );
  }

  if (capabilitiesQuery.isError || !capabilitiesQuery.data) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <ErrorState
          title={t('common.error')}
          message={t('common.error')}
          onRetry={() => void capabilitiesQuery.refetch()}
          retryLabel={t('common.retry')}
        />
      </div>
    );
  }

  // A platform administrator manages the platform, not organisations: no member seat, no workspace.
  if (capabilitiesQuery.data.member?.roleKey === 'platform_support') {
    return <Navigate to={paths.platform} replace />;
  }

  const context = contextQuery.data;
  const capabilities = capabilitiesQuery.data.effectiveCapabilities;
  const can = (capabilityKey: string): boolean => capabilities.includes(capabilityKey);

  // A check-in agent has nothing to manage: only their events and the scanner.
  if (capabilitiesQuery.data.member?.roleKey === 'checkin_staff') {
    return (
      <ThemeProvider value={{ organization: context.organization, branding: context.branding }}>
        <StaffHomePage slug={slug} organization={context.organization.name} onSignOut={() => logout.mutate()} />
      </ThemeProvider>
    );
  }

  const navigation = [
    { to: paths.workspace(slug), label: t('nav.dashboard'),
      icon: 'dashboard' as const, end: true, visible: true },
    {
      to: paths.events(slug),
      label: t('nav.events'),
      icon: 'events' as const,
      end: false,
      visible: can(CAPABILITY_KEYS.eventsView),
    },
    {
      to: paths.settings(slug),
      label: t('nav.settings'),
      icon: 'settings' as const,
      end: false,
      visible: true,
    },
    {
      to: paths.help(slug),
      label: t('help.title'),
      icon: 'help' as const,
      end: false,
      visible: true,
    },
  ].filter((item) => item.visible);

  return (
    <ThemeProvider
      value={{ organization: context.organization, branding: context.branding }}
    >
      <div className="min-h-screen bg-brand-background md:flex">
        <WorkspaceSidebar
          organizationName={context.organization.name}
          items={navigation}
          platformLabel={isPlatformAdmin ? t('plat.platformLink') : undefined}
        />
        <div className="min-w-0 flex-1">
          {/* Preferences and sign-out stay at the top right. */}
          <div className="flex items-center justify-end gap-2 px-4 pt-4 md:px-8">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={() => logout.mutate()} disabled={logout.isPending}>
              {t('nav.signOut')}
            </Button>
          </div>
          <main className="mx-auto max-w-6xl px-4 py-6 md:px-8">
            <PageTransition routeKey={sectionKey}>
              <Outlet context={{ context, capabilities, can } satisfies WorkspaceOutletContext} />
            </PageTransition>
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
}
