import { useQuery } from '@tanstack/react-query';
import type { PlatformUserSummary } from '@event-platform/shared';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { Pill, Section, toneForStatus } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { platformUsersApi } from '@/services/platform.api';
import { UserPanel } from './UserPanel';

type Status = '' | PlatformUserSummary['status'];
type Kind = '' | 'admin' | 'member';

/** Every account on the platform: find one, open it, act on it. */
export function UsersView(): JSX.Element {
  const { t, locale } = useI18n();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Status>('');
  const [kind, setKind] = useState<Kind>('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const users = useQuery({
    queryKey: ['platform', 'users', search, status, kind, page],
    queryFn: () => platformUsersApi.list({ search: search || undefined, status: status || undefined, kind: kind || undefined, page }),
    retry: false,
    placeholderData: (previous) => previous,
  });

  const items = users.data?.items ?? [];
  const pages = Math.max(1, Math.ceil((users.data?.total ?? 0) / (users.data?.pageSize ?? 20)));
  const reset = (apply: () => void): void => { apply(); setPage(1); };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <Input aria-label={t('users.search')} placeholder={t('users.search')} className="w-80" value={search} onChange={(e) => reset(() => setSearch(e.target.value))} />
        <Select aria-label={t('users.col.status')} className="w-56" value={status} onChange={(e) => reset(() => setStatus(e.target.value as Status))}>
          <option value="">{t('users.all')}</option>
          <option value="ACTIVE">{t('status.ACTIVE')}</option>
          <option value="PENDING_VERIFICATION">{t('users.status.PENDING_VERIFICATION')}</option>
          <option value="SUSPENDED">{t('status.SUSPENDED')}</option>
        </Select>
        <Select aria-label={t('users.title')} className="w-56" value={kind} onChange={(e) => reset(() => setKind(e.target.value as Kind))}>
          <option value="">{t('users.all')}</option>
          <option value="admin">{t('users.kind.admin')}</option>
          <option value="member">{t('users.kind.member')}</option>
        </Select>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <Section title={`${t('users.title')} · ${users.data?.total ?? 0}`}>
          {users.isLoading ? <LoadingState label={t('common.loading')} /> : null}
          {users.isError ? (
            <ErrorState title={t('common.error')} message={errorMessage(users.error, t('common.error'))} onRetry={() => void users.refetch()} retryLabel={t('common.retry')} />
          ) : null}
          {users.data && items.length === 0 ? <EmptyState title={t('users.empty')} /> : null}
          {items.length > 0 ? (
            <ul className="divide-y divide-line">
              {items.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(selectedId === u.id ? null : u.id)}
                    aria-pressed={selectedId === u.id}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-brand px-3 py-3 text-left transition duration-150 hover:bg-primary-soft',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50',
                      selectedId === u.id && 'bg-primary-soft',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-brand-text">{u.displayName ?? u.email}</span>
                      <span className="block truncate text-xs text-muted">{u.email}</span>
                      <span className="mt-0.5 block text-[11px] text-muted">
                        {t('users.col.lastActive')}: {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString(locale) : t('users.never')}
                        {' · '}{u.organizationCount} {t('users.col.orgs').toLowerCase()}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <Pill tone={toneForStatus(u.status)}>{u.status === 'PENDING_VERIFICATION' ? t('users.status.PENDING_VERIFICATION') : t(`status.${u.status}` as 'status.ACTIVE')}</Pill>
                      {u.isPlatformAdmin ? <Pill tone="info">{t('users.admin')}</Pill> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {pages > 1 ? (
            <div className="mt-4 flex items-center justify-between text-sm">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('plat.audit.prev')}</Button>
              <span className="tnum text-muted">{page} / {pages}</span>
              <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('plat.audit.next')}</Button>
            </div>
          ) : null}
        </Section>

        <div className="lg:sticky lg:top-6 lg:self-start">
          {selectedId ? <UserPanel key={selectedId} userId={selectedId} onGone={() => setSelectedId(null)} /> : (
            <Section title={t('users.actions')}><p className="text-sm text-muted">{t('users.pick')}</p></Section>
          )}
        </div>
      </div>
    </div>
  );
}
