import { paths } from '@/lib/paths';
import { Outlet, useOutletContext, useParams } from 'react-router-dom';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import type { WorkspaceOutletContext } from '@/components/layout/WorkspaceShell';
import { PageTransition } from '@/components/ui/PageTransition';
import { PageHeader } from '@/components/ui/section';
import { Tabs } from '@/components/ui/Tabs';

/** One place for everything that is configuration: the profile first, then the organisation. */
export default function SettingsLayout(): JSX.Element {
  const { slug = '' } = useParams<{ slug: string }>();
  const { t } = useI18n();
  const outlet = useOutletContext<WorkspaceOutletContext>();
  const { can } = outlet;
  const base = paths.settings(slug);

  const entries = [
    { path: 'profil', label: t('settings.profile'), visible: true },
    { path: 'apparence', label: t('nav.branding'), visible: can(CAPABILITY_KEYS.organizationManageBranding) },
    // Team page disabled: check-in agents are added on each event.
    // { path: 'equipe', label: t('nav.team'), visible: true },
    { path: 'acces', label: t('nav.access'), visible: can(CAPABILITY_KEYS.organizationViewMembers) },
    // Data retention page disabled for now:
    // { path: 'conservation', label: t('nav.retention'), visible: can(CAPABILITY_KEYS.registrationsErase) },
    // Audit log page disabled for now:
    // { path: 'journal', label: t('nav.audit'), visible: can(CAPABILITY_KEYS.organizationViewAuditLog) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <Tabs
        ariaLabel={t('settings.title')}
        items={entries.filter((entry) => entry.visible).map((entry) => ({ key: entry.path, label: entry.label, to: `${base}/${entry.path}` }))}
      />
      <PageTransition>
        <Outlet context={outlet} />
      </PageTransition>
    </div>
  );
}
