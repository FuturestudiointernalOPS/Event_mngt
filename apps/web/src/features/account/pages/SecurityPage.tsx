import { useMySpace } from '@/features/auth/landing';
import { TextLink } from '@/components/ui/button';
import { useI18n } from '@/app/providers/I18nProvider';
import { AuthCard } from '@/components/layout/AuthCard';
import { MfaPanel } from '../components/MfaPanel';

/** Standalone page for two-factor authentication (also reachable from Settings). */
export default function SecurityPage(): JSX.Element {
  const { t } = useI18n();
  const mySpace = useMySpace();
  return (
    <AuthCard title={t('mfa.title')}>
      <MfaPanel />
      <TextLink to={mySpace ?? '/'} className="block text-center text-sm">{t('common.back')}</TextLink>
    </AuthCard>
  );
}
