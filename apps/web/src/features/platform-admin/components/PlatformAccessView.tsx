import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { Pill, Section } from '@/components/ui/section';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { useStatusLabel } from '@/lib/status';
import { platformApi } from '@/services/platform.api';

/** Who can act where: the platform administrators and each organisation's administrators. */
export function PlatformAccessView(): JSX.Element {
  const { t } = useI18n();
  const statusLabel = useStatusLabel();
  const query = useQuery({ queryKey: ['platform', 'access'], queryFn: platformApi.access, retry: false });

  if (query.isLoading) return <LoadingState label={t('common.loading')} />;
  if (query.isError || !query.data) {
    return <ErrorState title={t('common.error')} message={errorMessage(query.error, t('common.error'))} onRetry={() => void query.refetch()} retryLabel={t('common.retry')} />;
  }

  return (
    <div className="space-y-6">
      <Section title={t('plat.access.admins')}>
        <ul className="divide-y divide-line">
          {query.data.platformAdmins.map((admin) => (
            <li key={admin.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold text-brand-text">{admin.displayName ?? admin.email}</p>
                <p className="text-xs text-muted">{admin.email}</p>
              </div>
              <Pill tone="success">{statusLabel(admin.status)}</Pill>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t('plat.access.orgs')}>
        <ul className="divide-y divide-line">
          {query.data.organizations.map((org) => (
            <li key={org.id} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-brand-text">{org.name} <span className="font-mono text-xs font-normal text-muted">{org.slug}</span></p>
                  <p className="text-xs text-muted">{t('plat.access.members', { n: org.memberCount })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Pill tone={org.status === 'ACTIVE' ? 'success' : 'danger'}>{statusLabel(org.status)}</Pill>
                  <Link to={`/workspace/${org.slug}/settings/access`} className="text-xs font-semibold text-brand-link hover:underline">{t('plat.access.open')}</Link>
                </div>
              </div>
              <ul className="mt-2 space-y-1">
                {org.admins.length === 0 ? <li className="text-xs text-muted">{t('plat.access.none')}</li> : org.admins.map((admin) => (
                  <li key={admin.email} className="text-xs text-muted">{admin.displayName ? `${admin.displayName} · ` : ''}{admin.email}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
