import { LoadingState } from '@/components/ui/states';
import { paths } from '@/lib/paths';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { AuthCard } from '@/components/layout/AuthCard';
import { LinkButton } from '@/components/ui/button';
import { authApi } from '@/services/auth.api';
import { ResendVerification } from '../components/ResendVerification';

type State = 'working' | 'done' | 'failed';

/** Landing page of the e-mailed verification link. The token is single-use. */
export default function VerifyEmailPage(): JSX.Element {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<State>(token ? 'working' : 'failed');

  // The link works once, and React may run the effect twice: both runs share one request.
  const request = useRef<{ token: string; result: Promise<unknown> } | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    if (request.current?.token !== token) {
      request.current = { token, result: authApi.verifyEmail(token) };
    }
    request.current.result
      .then(() => !cancelled && setState('done'))
      .catch(() => !cancelled && setState('failed'));
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AuthCard title={t('auth.verifyTitle')}>
      {state === 'working' ? <LoadingState label={t('common.loading')} /> : null}
      {state === 'done' ? <p role="status">{t('auth.verifyDone')}</p> : null}
      {state === 'failed' ? <p role="alert">{t('auth.verifyFailed')}</p> : null}
      {state === 'failed' ? <ResendVerification /> : null}
      <LinkButton to={paths.login} className="w-full">{t('auth.signIn')}</LinkButton>
    </AuthCard>
  );
}
