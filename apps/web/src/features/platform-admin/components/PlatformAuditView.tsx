import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { platformApi } from '@/services/platform.api';

/** The audit trail of every organisation in one place, filterable by organisation and action. */
export function PlatformAuditView(): JSX.Element {
  const { t, locale } = useI18n();
  const [page, setPage] = useState(1);
  const [organizationId, setOrganizationId] = useState('');
  const [action, setAction] = useState('');

  const orgs = useQuery({ queryKey: ['platform', 'overview', '', ''], queryFn: () => platformApi.overview({}), retry: false });
  const audit = useQuery({
    queryKey: ['platform', 'audit', page, organizationId, action],
    queryFn: () => platformApi.audit({ page, organizationId: organizationId || undefined, action: action || undefined }),
    retry: false,
  });

  const pages = audit.data ? Math.max(1, Math.ceil(audit.data.total / audit.data.pageSize)) : 1;
  const when = (iso: string): string => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(iso));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Select aria-label={t('plat.audit.org')} className="w-64" value={organizationId} onChange={(e) => { setOrganizationId(e.target.value); setPage(1); }}>
          <option value="">{t('plat.audit.all')}</option>
          {orgs.data?.items.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
        </Select>
        <Input aria-label={t('plat.audit.filter')} placeholder={t('plat.audit.filter')} className="w-64" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} />
      </div>

      {audit.isLoading ? <LoadingState label={t('common.loading')} /> : null}
      {audit.isError ? <ErrorState title={t('common.error')} message={errorMessage(audit.error, t('common.error'))} onRetry={() => void audit.refetch()} retryLabel={t('common.retry')} /> : null}
      {audit.data && audit.data.items.length === 0 ? <EmptyState title={t('plat.audit.empty')} /> : null}
      {audit.data && audit.data.items.length > 0 ? (
        <div className="overflow-x-auto rounded-card border border-line bg-brand-surface shadow-[var(--shadow-card)]">
          <table className="min-w-full text-sm">
            <thead className="bg-brand-background text-left text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">{t('plat.audit.when')}</th>
                <th className="px-4 py-3">{t('plat.audit.action')}</th>
                <th className="px-4 py-3">{t('plat.audit.org')}</th>
                <th className="px-4 py-3">{t('plat.audit.who')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {audit.data.items.map((entry) => (
                <tr key={entry.id} className="hover:bg-brand-background">
                  <td className="tnum whitespace-nowrap px-4 py-3 text-xs text-muted">{when(entry.createdAt)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-brand-text">{entry.action}</td>
                  <td className="px-4 py-3">{entry.organizationName ?? <span className="text-muted">{t('plat.platformSystem')}</span>}</td>
                  <td className="px-4 py-3 text-xs">{entry.actorEmail ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {pages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('plat.audit.prev')}</Button>
          <span className="tnum">{page} / {pages}</span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('plat.audit.next')}</Button>
        </div>
      ) : null}
    </div>
  );
}
