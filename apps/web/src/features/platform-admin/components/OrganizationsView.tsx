import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input, Select } from '@/components/ui/field';
import { Stat } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { platformApi } from '@/services/platform.api';
import { CreateOrganizationForm } from './CreateOrganizationForm';
import { OrganizationModulesCard } from './OrganizationModulesCard';
import { OrganizationEntitlements } from './OrganizationEntitlements';
import { OrganizationsTable } from './OrganizationsTable';

/** Every organisation with its figures: search, create, suspend, and its features. */
export function OrganizationsView(): JSX.Element {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | 'ACTIVE' | 'SUSPENDED'>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; slug: string } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const overview = useQuery({
    queryKey: ['platform', 'overview', search, status],
    queryFn: () => platformApi.overview({ search: search || undefined, status: status || undefined }),
    retry: false,
  });
  // The features panel opens under the whole table: bring it into view, or nothing seems to happen.
  const reveal = useCallback((panel: HTMLElement | null) => panel?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), []);
  const refresh = (): void => void queryClient.invalidateQueries({ queryKey: ['platform'] });

  const create = useMutation({
    mutationFn: platformApi.create,
    onSuccess: (created) => {
      setCreating(false);
      setCreateError(null);
      setNotice(`${t('plat.create.done')} (${created.name})`);
      setSelectedId(created.id);
      refresh();
    },
    onError: (error) => setCreateError(errorMessage(error, t('common.error'))),
  });
  const setOrgStatus = useMutation({
    mutationFn: (input: { id: string; status: 'ACTIVE' | 'SUSPENDED'; reason: string }) =>
      platformApi.setStatus(input.id, input.status, input.reason),
    onSuccess: () => {
      setNotice(null);
      refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (target: { id: string; slug: string }) => platformApi.deleteOrganization(target.id, target.slug),
    onSuccess: () => {
      setDeleting(null);
      setDeleteError(null);
      setSelectedId(null);
      refresh();
    },
    onError: (error) => setDeleteError(errorMessage(error, t('common.error'))),
  });

  const items = overview.data?.items ?? [];
  const sum = (pick: (o: (typeof items)[number]) => number): number => items.reduce((total, o) => total + pick(o), 0);

  return (
    <div className="space-y-6">
        <div className="flex justify-end">
          <Button onClick={() => setCreating(true)}>{t('plat.new')}</Button>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Stat label={t('plat.stat.orgs')} value={overview.data?.total ?? 0} />
          <Stat label={t('plat.stat.active')} value={items.filter((o) => o.status === 'ACTIVE').length} />
          <Stat label={t('plat.stat.suspended')} value={items.filter((o) => o.status === 'SUSPENDED').length} />
          <Stat label={t('plat.stat.events')} value={sum((o) => o.eventCount)} />
          <Stat label={t('plat.stat.regs')} value={sum((o) => o.registrationCount).toLocaleString()} />
        </div>

        {notice ? <p role="status" className="rounded-brand bg-success-soft p-3 text-sm font-medium text-success">{notice}</p> : null}
        {creating ? (
          <CreateOrganizationForm
            pending={create.isPending}
            error={createError}
            onSubmit={(body) => create.mutate(body)}
            onCancel={() => { setCreating(false); setCreateError(null); }}
          />
        ) : null}
        {setOrgStatus.isError ? (
          <ErrorState title={t('common.error')} message={errorMessage(setOrgStatus.error, t('common.error'))} />
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Input aria-label={t('plat.search')} placeholder={t('plat.search')} className="w-72" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select aria-label={t('plat.col.status')} className="w-48" value={status} onChange={(e) => setStatus(e.target.value as '' | 'ACTIVE' | 'SUSPENDED')}>
            <option value="">{t('plat.all')}</option>
            <option value="ACTIVE">{t('status.ACTIVE')}</option>
            <option value="SUSPENDED">{t('status.SUSPENDED')}</option>
          </Select>
        </div>

        {overview.isLoading ? <LoadingState label={t('common.loading')} /> : null}
        {overview.isError ? (
          <ErrorState
            title={t('common.error')}
            message={errorMessage(overview.error, t('common.error'))}
            onRetry={() => void overview.refetch()}
            retryLabel={t('common.retry')}
          />
        ) : null}
        {overview.data && items.length === 0 ? <EmptyState title={t('plat.empty')} /> : null}
        {items.length > 0 ? (
          <OrganizationsTable
            organizations={items}
            selectedId={selectedId}
            busyId={setOrgStatus.isPending ? (setOrgStatus.variables?.id ?? null) : null}
            onSelect={(id) => setSelectedId(selectedId === id ? null : id)}
            onSetStatus={(id, next, reason) => setOrgStatus.mutate({ id, status: next, reason })}
            onDelete={(id, slug) => setDeleting({ id, slug })}
          />
        ) : null}

        {selectedId ? (
          <section key={selectedId} ref={reveal} className="space-y-3">
            <h2 className="text-lg font-semibold text-brand-text">
              {t('plat.selected', { name: items.find((o) => o.id === selectedId)?.name ?? '' })}
            </h2>
            <OrganizationModulesCard key={selectedId} organizationId={selectedId} />
            <OrganizationEntitlements organizationId={selectedId} />
          </section>
        ) : null}
      {deleting ? (
        <ConfirmDialog
          title={t('plat.delete.title')}
          message={t('plat.delete.body')}
          confirmLabel={t('plat.delete')}
          danger
          busy={remove.isPending}
          error={deleteError}
          requireText={deleting.slug}
          requireHint={t('plat.delete.type')}
          onConfirm={() => remove.mutate(deleting)}
          onCancel={() => { setDeleting(null); setDeleteError(null); }}
        />
      ) : null}
    </div>
  );
}
