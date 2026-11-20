import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, Outlet, useNavigate, useParams } from 'react-router-dom';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { WorkspaceSidebar } from './WorkspaceSidebar';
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
  const { t, locale, setLocale } = useI18n();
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
    onSuccess: () => navigate('/login', { replace: true }),
  });

  if (contextQuery.isLoading || capabilitiesQuery.isLoading) {
    return <LoadingState label={t('common.loading')} />;
  }

  if (contextQuery.isError || !contextQuery.data) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <ErrorState
          title={t('common.error')}
          message={t('workspace.onboarding')}
          onRetry={() => void contextQuery.refetch()}
          retryLabel={t('common.retry')}
        />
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

  const context = contextQuery.data;
  const capabilities = capabilitiesQuery.data.effectiveCapabilities;
  const can = (capabilityKey: string): boolean => capabilities.includes(capabilityKey);
  const supportMode = capabilitiesQuery.data.member?.roleKey === 'platform_support';

  const navigation = [
    { to: `/workspace/${slug}`, label: t('nav.dashboard'),
      icon: 'dashboard' as const, end: true, visible: true },
    {
      to: `/workspace/${slug}/events`,
      label: t('nav.events'),
      icon: 'events' as const,
      end: false,
      visible: can(CAPABILITY_KEYS.eventsView),
    },
    {
      to: `/workspace/${slug}/team`,
      label: t('nav.team'),
      icon: 'team' as const,
      end: false,
      visible: can(CAPABILITY_KEYS.organizationViewMembers),
    },
    {
      to: `/workspace/${slug}/settings/branding`,
      label: t('nav.branding'),
      icon: 'branding' as const,
      end: false,
      visible: can(CAPABILITY_KEYS.organizationManageBranding),
    },
    {
      to: `/workspace/${slug}/settings/access`,
      label: t('nav.access'),
      icon: 'access' as const,
      end: false,
      visible: can(CAPABILITY_KEYS.organizationViewMembers),
    },
    {
      to: `/workspace/${slug}/settings/retention`,
      label: t('nav.retention'),
      icon: 'retention' as const,
      end: false,
      visible: can(CAPABILITY_KEYS.registrationsErase),
    },
    {
      to: `/workspace/${slug}/audit`,
      label: t('nav.audit'),
      icon: 'audit' as const,
      end: false,
      visible: can(CAPABILITY_KEYS.organizationViewAuditLog),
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
          securityLabel={t('nav.security')}
          securityTo="/account/security"
          signOutLabel={t('nav.signOut')}
          onSignOut={() => logout.mutate()}
          signingOut={logout.isPending}
          platformLabel={isPlatformAdmin ? t('plat.platformLink') : undefined}
          themeLabel={t('nav.theme')}
          themeState={t('nav.themeActive')}
          locale={locale}
          onLocaleChange={setLocale}
        />
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto max-w-6xl">
            {supportMode ? (
              <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">
                <span>{t('plat.supportBanner', { org: context.organization.name })}</span>
                <Link to="/platform" className="font-semibold underline">{t('plat.backToConsole')}</Link>
              </div>
            ) : null}
            <Outlet context={{ context, capabilities, can } satisfies WorkspaceOutletContext} />
          </div>
        </main>
      </div>
    </ThemeProvider>
  );
}
