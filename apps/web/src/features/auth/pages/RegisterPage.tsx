import { paths } from '@/lib/paths';
import { pendingInvitationPath } from '@/lib/pending-invitation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, TextLink } from '@/components/ui/button';
import { registerRequestSchema, type RegisterRequest } from '@event-platform/shared';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useMySpace } from '../landing';
import { useI18n } from '@/app/providers/I18nProvider';
import { AuthCard } from '@/components/layout/AuthCard';
import { Field, Input } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { ApiRequestError } from '@/services/api-client';
import { authApi } from '@/services/auth.api';
import { ResendVerification } from '../components/ResendVerification';

export default function RegisterPage(): JSX.Element {
  const { t } = useI18n();
  const [failure, setFailure] = useState<string | null>(null);
  const [registered, setRegistered] = useState<string | null>(null);
  const mySpace = useMySpace();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterRequest>({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      await authApi.register({
        email: values.email,
        password: values.password,
        displayName: values.displayName ? values.displayName : undefined,
      });
      setRegistered(values.email);
    } catch (error) {
      setFailure(error instanceof ApiRequestError ? error.message : t('common.error'));
    }
  });

  // Already signed in: there is no account to create.
  if (mySpace) return <Navigate to={pendingInvitationPath() ?? mySpace} replace />;

  return (
    <AuthCard title={t('auth.registerTitle')}>
          {pendingInvitationPath() ? <p className="text-sm font-medium text-brand-text">{t('team.joinSameEmail')}</p> : null}
          {registered ? (
            <div className="space-y-4">
              <p role="status" className="text-brand-text">
                {t('auth.checkEmail')}
              </p>
              <ResendVerification email={registered} />
            </div>
          ) : (
            <form className="space-y-4" onSubmit={onSubmit} noValidate>
              <Field
                label={t('auth.displayName')}
                htmlFor="displayName"
                error={errors.displayName?.message}
              >
                <Input id="displayName" autoComplete="name" {...register('displayName')} />
              </Field>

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
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
              </Field>

              {failure ? (
                <p role="alert" className="text-sm font-medium text-danger">
                  {failure}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {t('auth.createAccount')}
              </Button>
            </form>
          )}

          <p className="text-sm text-muted">
            {t('auth.haveAccount')}{' '}
            <TextLink to={paths.login}>
              {t('auth.signIn')}
            </TextLink>
          </p>
    </AuthCard>
  );
}
