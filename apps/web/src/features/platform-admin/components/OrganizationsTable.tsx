import type { PlatformOrganizationOverview } from '@event-platform/shared';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Pill } from '@/components/ui/section';
import { cn } from '@/lib/cn';
import { useStatusLabel } from '@/lib/status';

export interface OrganizationsTableProps {
  organizations: PlatformOrganizationOverview[];
  selectedId: string | null;
  busyId: string | null;
  onSelect: (id: string) => void;
  onSetStatus: (id: string, status: 'ACTIVE' | 'SUSPENDED', reason: string) => void;
  onDelete: (id: string, slug: string) => void;
}

/** Organisations with their figures; suspending asks for a confirmation and an optional reason. */
export function OrganizationsTable(props: OrganizationsTableProps): JSX.Element {
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const date = (iso: string): string => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));

  return (
    <div className="overflow-x-auto rounded-card border border-line bg-brand-surface shadow-[var(--shadow-card)]">
      <table className="min-w-full text-sm">
        <thead className="bg-brand-background text-left text-[11px] font-semibold uppercase tracking-wider text-muted">
          <tr>
            <th className="px-4 py-3">{t('plat.col.org')}</th>
            <th className="px-4 py-3">{t('plat.col.status')}</th>
            <th className="px-4 py-3 text-right">{t('plat.col.members')}</th>
            <th className="px-4 py-3 text-right">{t('plat.col.events')}</th>
            <th className="px-4 py-3 text-right">{t('plat.col.regs')}</th>
            <th className="px-4 py-3">{t('plat.col.created')}</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {props.organizations.map((org) => {
            const suspended = org.status === 'SUSPENDED';
            const isConfirming = confirming === org.id;
            return (
              <tr key={org.id} className={cn('align-top', props.selectedId === org.id && 'bg-primary-soft')}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-brand-text">{org.name}</p>
                  <p className="font-mono text-xs text-muted">{org.slug}</p>
                </td>
                <td className="px-4 py-3">
                  <Pill tone={suspended ? 'danger' : 'success'}>{statusLabel(org.status)}</Pill>
                </td>
                <td className="tnum px-4 py-3 text-right">{org.memberCount}</td>
                <td className="tnum px-4 py-3 text-right">{org.eventCount}</td>
                <td className="tnum px-4 py-3 text-right">{org.registrationCount.toLocaleString()}</td>
                <td className="tnum px-4 py-3 text-muted">{date(org.createdAt)}</td>
                <td className="px-4 py-3">
                  {isConfirming ? (
                    <div className="w-72 space-y-2">
                      {!suspended ? <p className="text-xs text-muted">{t('plat.suspendWarn')}</p> : null}
                      <Input aria-label={t('plat.reason')} placeholder={t('plat.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant={suspended ? 'primary' : 'danger'}
                          disabled={props.busyId === org.id}
                          onClick={() => {
                            props.onSetStatus(org.id, suspended ? 'ACTIVE' : 'SUSPENDED', reason);
                            setConfirming(null);
                            setReason('');
                          }}
                        >
                          {suspended ? t('plat.confirmReactivate') : t('plat.confirmSuspend')}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setConfirming(null)}>
                          {t('plat.cancel')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant={props.selectedId === org.id ? 'primary' : 'secondary'} onClick={() => props.onSelect(org.id)}>
                        {t('plat.functions')}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { setConfirming(org.id); setReason(''); }}>
                        {suspended ? t('plat.reactivate') : t('plat.suspend')}
                      </Button>
                      {suspended ? (
                        <Button size="sm" variant="danger" onClick={() => props.onDelete(org.id, org.slug)}>{t('plat.delete')}</Button>
                      ) : null}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
