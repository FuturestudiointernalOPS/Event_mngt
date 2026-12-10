import { preferredSeat } from '@/features/check-in/staff-access';
import { landingFor, reachable } from '../landing';
import { SignOutButton } from '../components/SignOutButton';
import { LinkButton } from '@/components/ui/button';
import { paths } from '@/lib/paths';
import { pendingInvitationPath } from '@/lib/pending-invitation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, TextLink } from '@/components/ui/button';
import { loginRequestSchema, type LoginRequest } from '@event-platform/shared';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { LoadingState } from '@/components/ui/states';
import { AuthCard } from '@/components/layout/AuthCard';
import { Field, Input } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { authApi } from '@/services/auth.api';
import { ApiRequestError } from '@/services/api-client';
import { useSessionStore } from '@/stores/session.store';
import { ResendVerification } from '../components/ResendVerification';

export default function LoginPage(): JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Only same-site paths are honoured, so the parameter cannot redirect off-site.
  const requested = params.get('next');
  const next = requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : pendingInvitationPath();
  const [failure, setFailure] = useState<string | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const [unverified, setUnverified] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const status = useSessionStore((state) => state.status);
  const memberships = useSessionStore((state) => state.memberships);
  const isPlatformAdmin = useSessionStore((state) => state.user?.isPlatformAdmin === true);
  const email = useSessionStore((state) => state.user?.email);
  const sessionReady = useSessionStore((state) => state.sessionReady);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '' },
  });

  // A session saved in the browser is being checked: no form that then turns into something else.
  if (!sessionReady) return <AuthCard title={t('auth.title')}><LoadingState label={t('common.loading')} /></AuthCard>;

  if (status === 'authenticated') {
    const first = preferredSeat(memberships);
    const target = reachable(next, landingFor(first?.organizationSlug, isPlatformAdmin), isPlatformAdmin);
    // Already signed in: carry on, or sign out to use another account. Never a dead end.
    return (
      <AuthCard title={t('auth.title')}>
        <p className="text-sm text-brand-text">{t('auth.alreadyIn', { email: email ?? '' })}</p>
        <div className="flex flex-wrap gap-2">
          <LinkButton to={target}>{t('auth.continue')}</LinkButton>
          <SignOutButton variant="outline" label={t('auth.switch')} />
        </div>
      </AuthCard>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    setUnverified(null);
    try {
      const session = await authApi.login(needsCode ? { ...values, mfaCode } : values);
      const first = preferredSeat(session.memberships);
      const admin = session.user.isPlatformAdmin === true;
      navigate(reachable(next, landingFor(first?.organizationSlug, admin), admin), {
        replace: true,
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 'mfa_required') {
        setNeedsCode(true);
        return;
      }
      if (error instanceof ApiRequestError && error.code === 'email_not_verified') {
        setUnverified(values.email);
      }
      setFailure(
        error instanceof ApiRequestError ? error.message : t('common.error'),
      );
    }
  });

  return (
    <AuthCard title={t('auth.title')}>
          <form className="space-y-4" onSubmit={onSubmit} noValidate>
            <Field label={t('auth.email')} htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
            </Field>

            <Field
              label={t('auth.password')}
              htmlFor="password"
              error={errors.password?.message}
            >
              <PasswordInput
                id="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
            </Field>

            {needsCode ? (
              <Field label={t('mfa.code')} htmlFor="mfa-code" hint={t('mfa.loginHint')}>
                <Input id="mfa-code" autoComplete="one-time-code" autoFocus required value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} />
              </Field>
            ) : null}

            {failure ? (
              <p role="alert" className="text-sm font-medium text-danger">
                {failure}
              </p>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? t('auth.signingIn') : t('auth.signIn')}
            </Button>
          </form>

          {unverified ? <ResendVerification key={unverified} email={unverified} /> : null}

          <p className="text-sm text-muted">
            <TextLink to={paths.forgotPassword} className="block">{t('auth.forgotPassword')}</TextLink>
            {t('auth.needAccount')}{' '}
            <Link to={paths.createAccount} className="font-medium text-brand-link underline">
              {t('auth.createAccount')}
            </Link>
          </p>
    </AuthCard>
  );
}
