import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { AuthCard } from '@/components/layout/AuthCard';
import { landingFor, reachable } from '@/features/auth/landing';
import { preferredSeat } from '@/features/check-in/staff-access';
import { useSessionStore } from '@/stores/session.store';
import { ProfileSection } from '../components/ProfileSection';

/** Shown once, at a new account's first sign-in. */
export default function CompleteProfilePage(): JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const completed = useSessionStore((state) => state.user?.profileCompleted === true);
  const slug = useSessionStore((state) => preferredSeat(state.memberships)?.organizationSlug);
  const isPlatformAdmin = useSessionStore((state) => state.user?.isPlatformAdmin === true);
  // Only same-site paths are honoured, so the parameter cannot redirect off-site.
  const requested = params.get('next');
  const next = reachable(requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : null, landingFor(slug, isPlatformAdmin), isPlatformAdmin);

  if (completed) return <Navigate to={next} replace />;

  return (
    <AuthCard title={t('profile.welcomeTitle')}>
      <p className="text-sm text-muted">{t('profile.welcomeLead')}</p>
      <ProfileSection submitLabel={t('profile.continue')} onSaved={() => navigate(next, { replace: true })} />
    </AuthCard>
  );
}
