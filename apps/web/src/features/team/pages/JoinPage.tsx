import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { AuthCard } from '@/components/layout/AuthCard';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/states';
import { paths } from '@/lib/paths';
import { forgetInvitation, rememberInvitation } from '@/lib/pending-invitation';
import { ApiRequestError } from '@/services/api-client';
import { authApi } from '@/services/auth.api';
import { teamApi } from '@/services/team.api';
import { useSessionStore } from '@/stores/session.store';
import { InvitationEntry } from '../components/InvitationEntry';

/**
 * Accepting an invitation requires the invited e-mail address. A new check-in agent only
 * chooses a password here; other new members create an account and are brought back.
 */
export default function JoinPage(): JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const status = useSessionStore((state) => state.status);
  const ready = useSessionStore((state) => state.sessionReady);
  const email = useSessionStore((state) => state.user?.email);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const workspace = params.get('workspace') ?? '';
  const token = params.get('token') ?? '';
  const signedIn = status === 'authenticated';

  useEffect(() => {
    if (ready && !signedIn && token) rememberInvitation(token, workspace);
  }, [ready, signedIn, token, workspace]);

  async function accept(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const joined = await teamApi.acceptInvitation(token);
      forgetInvitation();
      const current = await authApi.me();
      useSessionStore.getState().setUser(current.user, current.memberships);
      navigate(paths.workspace(joined.organizationSlug), { replace: true });
    } catch (failure) {
      // A used or foreign link must not keep calling the person back at every sign-in.
      forgetInvitation();
      setError(failure instanceof ApiRequestError ? failure.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  async function switchAccount(): Promise<void> {
    await authApi.logout();
    rememberInvitation(token, workspace);
  }

  if (!ready) return <LoadingState label={t('common.loading')} />;

  return (
    <AuthCard title={t('team.joinTitle')}>
      {signedIn ? (
        <>
          <p className="text-sm">{workspace ? t('team.joinBody', { workspace }) : t('team.joinBodyGeneric')}</p>
          <p className="text-sm text-muted">{t('team.joinSignedInAs', { email: email ?? '' })}</p>
          {error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : null}
          <Button className="w-full" onClick={() => void accept()} disabled={busy || !token}>
            {t('team.accept')}
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => void switchAccount()}>
            {t('team.joinOtherAccount')}
          </Button>
        </>
      ) : (
        <InvitationEntry token={token} workspace={workspace} />
      )}
    </AuthCard>
  );
}
