import { PageFallback } from '@/components/ui/states';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { RequireWorkspaceCapability } from '@/features/capabilities/components/RequireWorkspaceCapability';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from './guards/RequireAuth';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage'));
const PlatformAdminPage = lazy(
  () => import('@/features/platform-admin/pages/PlatformAdminPage'),
);
const WorkspaceDashboardPage = lazy(
  () => import('@/features/workspace/pages/WorkspaceDashboardPage'),
);
const BrandingSettingsPage = lazy(
  () => import('@/features/branding/pages/BrandingSettingsPage'),
);
const AccessSettingsPage = lazy(
  () => import('@/features/capabilities/pages/AccessSettingsPage'),
);
const SettingsLayout = lazy(() => import('@/features/settings/pages/SettingsLayout'));
const ProfilePage = lazy(() => import('@/features/settings/pages/ProfilePage'));
// Data retention page disabled for now:
// const RetentionPage = lazy(() => import('@/features/workspace/pages/RetentionPage'));
const EventsListPage = lazy(() => import('@/features/events/pages/EventsListPage'));
const EventCreatePage = lazy(() => import('@/features/events/pages/EventCreatePage'));
const PublicEventPage = lazy(() => import('@/features/public/pages/PublicEventPage'));
const EventRegistrationPage = lazy(
  () => import('@/features/public/pages/EventRegistrationPage'),
);
const CheckInPage = lazy(() => import('@/features/check-in/pages/CheckInPage'));
const CompleteProfilePage = lazy(() => import('@/features/account/pages/CompleteProfilePage'));
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage'));
const OnboardingPage = lazy(() => import('@/features/onboarding/pages/OnboardingPage'));
const JoinPage = lazy(() => import('@/features/team/pages/JoinPage'));
// Team page disabled: check-in agents are added on each event (CheckInButton).
// const TeamPage = lazy(() => import('@/features/team/pages/TeamPage'));
const EventLayout = lazy(() => import('@/features/events/pages/EventLayout'));
const OverviewTab = lazy(() => import('@/features/events/tabs/OverviewTab'));
const RegistrationSetupTab = lazy(() => import('@/features/events/tabs/RegistrationSetupTab'));
const RegistrationsTab = lazy(() => import('@/features/events/tabs/RegistrationsTab'));
const VisitorsTab = lazy(() => import('@/features/events/tabs/VisitorsTab'));
const ShowcaseTab = lazy(() => import('@/features/events/tabs/ShowcaseTab'));
const NetworkingTab = lazy(() => import('@/features/events/tabs/NetworkingTab'));
const CheckInTab = lazy(() => import('@/features/events/tabs/CheckInTab'));
// Reports page disabled for now:
// const ReportsTab = lazy(() => import('@/features/events/tabs/ReportsTab'));
const PublicWallPage = lazy(() => import('@/features/public/pages/PublicWallPage'));
// Outcomes page disabled for now:
// const OutcomesTab = lazy(() => import('@/features/events/tabs/OutcomesTab'));
const PublicShowcasePage = lazy(() => import('@/features/public/pages/PublicShowcasePage'));
const SecurityPage = lazy(() => import('@/features/account/pages/SecurityPage'));
// Audit log page disabled for now:
// const AuditPage = lazy(() => import('@/features/audit/pages/AuditPage'));
const ParticipantPage = lazy(() => import('@/features/participant/pages/ParticipantPage'));
const HomePage = lazy(() => import('@/features/public/pages/HomePage'));
const CatalogPage = lazy(() => import('@/features/public/pages/CatalogPage'));
const HelpPage = lazy(() => import('@/features/help/pages/HelpPage'));
const SignUpPage = lazy(() => import('@/features/public/pages/SignUpPage'));
const NotFoundPage = lazy(() => import('./NotFoundPage'));

function suspended(node: ReactNode): JSX.Element {
  return <Suspense fallback={<PageFallback />}>{node}</Suspense>;
}

/**
 * Route tree mirrors docs/09-frontend-architecture.md. Addresses are listed in
 * `lib/paths.ts`; the ones used before are translated by `lib/legacy-paths.ts`.
 */
export const router = createBrowserRouter([
  { path: '/', element: suspended(<HomePage />) },
  { path: '/evenements', element: suspended(<CatalogPage />) },
  { path: '/inscriptions', element: suspended(<SignUpPage />) },

  // Auth
  { path: '/connexion', element: suspended(<LoginPage />) },
  { path: '/creer-un-compte', element: suspended(<RegisterPage />) },
  { path: '/verifier-email', element: suspended(<VerifyEmailPage />) },
  { path: '/mot-de-passe-oublie', element: suspended(<ForgotPasswordPage />) },
  { path: '/nouveau-mot-de-passe', element: suspended(<ResetPasswordPage />) },
  { path: '/creer-mon-organisation', element: <RequireAuth>{suspended(<OnboardingPage />)}</RequireAuth> },
  { path: '/mon-compte/faire-connaissance', element: <RequireAuth>{suspended(<CompleteProfilePage />)}</RequireAuth> },
  { path: '/mon-compte/securite', element: <RequireAuth>{suspended(<SecurityPage />)}</RequireAuth> },
  { path: '/invitation', element: suspended(<JoinPage />) },

  // Super Admin (Future Studio branding, cross-tenant views)
  {
    path: '/administration',
    element: <RequireAuth>{suspended(<PlatformAdminPage />)}</RequireAuth>,
  },

  // Organisation workspace
  {
    path: '/organisation/:slug',
    element: <RequireAuth>{suspended(<WorkspaceShell />)}</RequireAuth>,
    children: [
      { index: true, element: suspended(<WorkspaceDashboardPage />) },
      {
        path: 'evenements',
        element: suspended(
          <RequireWorkspaceCapability capability={CAPABILITY_KEYS.eventsView}>
            <EventsListPage />
          </RequireWorkspaceCapability>,
        ),
      },
      {
        path: 'evenements/nouveau',
        element: suspended(
          <RequireWorkspaceCapability capability={CAPABILITY_KEYS.eventsCreate}>
            <EventCreatePage />
          </RequireWorkspaceCapability>,
        ),
      },
      {
        path: 'evenements/:eventRef',
        element: suspended(
          <RequireWorkspaceCapability capability={CAPABILITY_KEYS.eventsView}>
            <EventLayout />
          </RequireWorkspaceCapability>,
        ),
        children: [
          { index: true, element: suspended(<OverviewTab />) },
          { path: 'formulaire', element: suspended(<RegistrationSetupTab />) },
          { path: 'inscrits', element: suspended(<RegistrationsTab />) },
          { path: 'visiteurs', element: suspended(<VisitorsTab />) },
          { path: 'projets', element: suspended(<ShowcaseTab />) },
          { path: 'rencontres', element: suspended(<NetworkingTab />) },
          { path: 'accueil', element: suspended(<CheckInTab />) },
          // { path: 'resultats', element: suspended(<OutcomesTab />) },
          // { path: 'rapports', element: suspended(<ReportsTab />) },
          // A removed or mistyped tab shows the event itself.
          { path: '*', element: <Navigate to=".." replace /> },
        ],
      },
      { path: 'aide', element: suspended(<HelpPage />) },
      {
        path: 'parametres',
        element: suspended(<SettingsLayout />),
        children: [
          { index: true, element: <Navigate to="profil" replace /> },
          { path: 'profil', element: suspended(<ProfilePage />) },
          // { path: 'equipe', element: suspended(<TeamPage />) },
          // { path: 'journal', element: suspended(<AuditPage />) },
          {
            path: 'apparence',
            element: suspended(
              <RequireWorkspaceCapability capability={CAPABILITY_KEYS.organizationManageBranding}>
                <BrandingSettingsPage />
              </RequireWorkspaceCapability>,
            ),
          },
          // {
          //   path: 'conservation',
          //   element: suspended(
          //     <RequireWorkspaceCapability capability={CAPABILITY_KEYS.registrationsErase}>
          //       <RetentionPage />
          //     </RequireWorkspaceCapability>,
          //   ),
          // },
          {
            path: 'acces',
            element: suspended(
              <RequireWorkspaceCapability capability={CAPABILITY_KEYS.organizationViewMembers}>
                <AccessSettingsPage />
              </RequireWorkspaceCapability>,
            ),
          },
          { path: '*', element: <Navigate to=".." replace /> },
        ],
      },
    ],
  },

  // Public event experience
  { path: '/evenements/:eventSlug', element: suspended(<PublicEventPage />) },
  { path: '/evenements/:eventSlug/inscription', element: suspended(<EventRegistrationPage />) },
  { path: '/evenements/:eventSlug/projets', element: suspended(<PublicShowcasePage />) },
  { path: '/evenements/:eventSlug/mur', element: suspended(<PublicWallPage />) },

  // Participant experience: opened from the link in the badge e-mail, authenticated by its
  // credential rather than by a staff session.
  { path: '/mon-espace', element: suspended(<ParticipantPage />) },

  // Event staff / check-in
  {
    path: '/organisation/:slug/evenements/:eventRef/scanner',
    element: <RequireAuth>{suspended(<CheckInPage />)}</RequireAuth>,
  },

  { path: '*', element: suspended(<NotFoundPage />) },
]);
