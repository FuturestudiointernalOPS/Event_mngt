import { useI18n } from '@/app/providers/I18nProvider';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Section } from '@/components/ui/section';
import { ProfileSection } from '@/features/account/components/ProfileSection';
import { MfaPanel } from '@/features/account/components/MfaPanel';
import { useSessionStore } from '@/stores/session.store';

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }): JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="text-sm font-medium text-brand-text">{label}</p>
        {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** The signed-in person: who they are, how they like the app, and how their account is protected. */
export default function ProfilePage(): JSX.Element {
  const { t } = useI18n();
  const user = useSessionStore((state) => state.user);

  return (
    <div className="space-y-5">
      <Section title={t('settings.profile.account')}>
        <dl className="divide-y divide-line">
          <Row label={t('settings.profile.email')}>
            <dd className="text-sm text-muted">{user?.email}</dd>
          </Row>
        </dl>
      </Section>

      <Section title={t('profile.about')}>
        <ProfileSection submitLabel={t('common.save')} />
      </Section>

      <Section title={t('settings.profile.preferences')}>
        <div className="divide-y divide-line">
          <Row label={t('settings.profile.language')}>
            <LanguageSwitcher />
          </Row>
          <Row label={t('settings.profile.appearance')} hint={t('settings.profile.appearanceHint')}>
            <ThemeToggle />
          </Row>
        </div>
      </Section>

      <Section title={t('settings.profile.security')}>
        <p className="mb-4 text-sm text-muted">{t('settings.profile.securityHint')}</p>
        <MfaPanel />
      </Section>
    </div>
  );
}
