import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button, LinkButton } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { paths } from '@/lib/paths';
import { invitationPath } from '@/lib/pending-invitation';
import { teamApi } from '@/services/team.api';
import { StaffActivationForm } from './StaffActivationForm';

/** What somebody who is not signed in sees on an invitation link. */
export function InvitationEntry({ token, workspace }: { token: string; workspace: string }): JSX.Element {
  const { t } = useI18n();
  const preview = useQuery({
    queryKey: ['invitation', token],
    queryFn: () => teamApi.invitationPreview(token),
    enabled: Boolean(token),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const signIn = (
    <LinkButton to={`${paths.login}?next=${encodeURIComponent(invitationPath(token, workspace))}`} variant="outline" className="w-full">
      {t('team.joinHaveAccount')}
    </LinkButton>
  );

  if (preview.isLoading) return <LoadingState label={t('common.loading')} />;

  if (!preview.data) {
    return (
      <>
        <p role="alert" className="text-sm font-medium text-danger">{errorMessage(preview.error, t('common.error'))}</p>
        {token ? <Button className="w-full" onClick={() => void preview.refetch()}>{t('common.retry')}</Button> : null}
        {signIn}
      </>
    );
  }

  if (preview.data.activation === 'SET_PASSWORD') return <StaffActivationForm token={token} preview={preview.data} />;

  return (
    <>
      <p className="text-sm">{workspace ? t('team.joinBody', { workspace }) : t('team.joinBodyGeneric')}</p>
      <p className="text-sm text-muted">{t('team.joinSameEmail')}</p>
      {preview.data.activation === 'STANDARD' ? (
        <LinkButton to={paths.createAccount} className="w-full">{t('auth.createAccount')}</LinkButton>
      ) : null}
      {signIn}
    </>
  );
}
