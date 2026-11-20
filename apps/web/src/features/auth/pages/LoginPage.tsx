import { zodResolver } from '@hookform/resolvers/zod';
import { loginRequestSchema, type LoginRequest } from '@event-platform/shared';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { authApi } from '@/services/auth.api';
import { ApiRequestError } from '@/services/api-client';
import { useSessionStore } from '@/stores/session.store';

/** Where a signed-in person lands: the platform console for a platform admin, else their workspace, else onboarding. */
export function landingFor(workspaceSlug: string | undefined, isPlatformAdmin: boolean): string {
  if (isPlatformAdmin) return '/platform';
  return workspaceSlug ? `/workspace/${workspaceSlug}` : '/onboarding';
}

export default function LoginPage(): JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Only same-site paths are honoured, so the parameter cannot redirect off-site.
  const requested = params.get('next');
  const next = requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : null;
  const [failure, setFailure] = useState<string | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const status = useSessionStore((state) => state.status);
  const memberships = useSessionStore((state) => state.memberships);
  const isPlatformAdmin = useSessionStore((state) => state.user?.isPlatformAdmin === true);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '' },
  });

  if (status === 'authenticated') {
    const first = memberships[0];
    return <Navigate to={next ?? landingFor(first?.organizationSlug, isPlatformAdmin)} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      const session = await authApi.login(needsCode ? { ...values, mfaCode } : values);
      const first = session.memberships[0];
      navigate(next ?? landingFor(first?.organizationSlug, session.user.isPlatformAdmin === true), {
        replace: true,
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 'mfa_required') {
        setNeedsCode(true);
        return;
      }
      setFailure(
        error instanceof ApiRequestError ? error.message : t('common.error'),
      );
    }
  });

  return (
    <ThemeProvider value={null}>
      <div className="flex min-h-screen items-center justify-center bg-brand-background px-4">
        <div className="w-full max-w-sm rounded-card border border-line bg-brand-surface p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-brand-text">{t('auth.title')}</h1>

          <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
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

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? t('auth.signingIn') : t('auth.signIn')}
            </Button>
          </form>

          <p className="mt-6 text-sm text-muted">
            <Link to="/forgot-password" className="block text-brand-link underline">{t('auth.forgotPassword')}</Link>
            {t('auth.needAccount')}{' '}
            <Link to="/register" className="font-medium text-brand-link underline">
              {t('auth.createAccount')}
            </Link>
          </p>
        </div>
      </div>
    </ThemeProvider>
  );
}
