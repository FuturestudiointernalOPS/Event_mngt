import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/app/providers/I18nProvider';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { accountApi } from '@/services/account.api';
import { ProfileForm } from './ProfileForm';

/** Loads the person's own answers, then shows them for editing. */
export function ProfileSection({ submitLabel, onSaved }: { submitLabel: string; onSaved?: () => void }): JSX.Element {
  const { t } = useI18n();
  // Always read afresh: the form copies these values once, when it appears.
  const profile = useQuery({ queryKey: ['account-profile'], queryFn: accountApi.profile, gcTime: 0 });

  if (profile.isError) return <ErrorState title={t('common.error')} message={errorMessage(profile.error, t('common.error'))} />;
  if (!profile.data) return <LoadingState label={t('common.loading')} />;
  return <ProfileForm profile={profile.data} submitLabel={submitLabel} onSaved={onSaved} />;
}
