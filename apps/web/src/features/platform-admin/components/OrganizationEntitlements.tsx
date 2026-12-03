import { MoreList } from '@/components/ui/MoreList';
import { Collapsible } from '@/components/ui/Collapsible';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CAPABILITY_MODULES, type CapabilityAssignmentView } from '@event-platform/shared';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { capabilitiesApi } from '@/features/capabilities/capabilities.api';
import { errorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';

/** The features an organisation is entitled to, switched on or off by a platform administrator. */
export function OrganizationEntitlements({ organizationId }: { organizationId: string }): JSX.Element {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.platformOrganizationCapabilities(organizationId),
    queryFn: () => capabilitiesApi.organizationEntitlements(organizationId),
    retry: false,
  });

  const change = useMutation({
    mutationFn: (capability: CapabilityAssignmentView) =>
      capability.organizationEntitled
        ? capabilitiesApi.revokeOrganization(organizationId, capability.key)
        : capabilitiesApi.grantOrganization(organizationId, capability.key),
    onMutate: (capability) => setPendingKey(capability.key),
    onSuccess: (view) => {
      queryClient.setQueryData(queryKeys.platformOrganizationCapabilities(organizationId), view);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'overview'] });
      setPendingKey(null);
    },
    onError: () => setPendingKey(null),
  });

  if (query.isLoading) return <LoadingState label={t('common.loading')} />;
  if (query.isError || !query.data) {
    return (
      <ErrorState
        title={t('common.error')}
        message={errorMessage(query.error, t('common.error'))}
        onRetry={() => void query.refetch()}
        retryLabel={t('common.retry')}
      />
    );
  }

  const entitlements = query.data;

  return (
    <div className="space-y-4">
      {change.isError ? (
        <ErrorState title={t('common.error')} message={errorMessage(change.error, t('common.error'))} />
      ) : null}
      <p className="rounded-brand bg-surface-container-low p-4 text-sm text-muted">
        {t('platform.entitlement', {
          organization: entitlements.organization.name,
          granted: entitlements.capabilities.filter((entry) => entry.organizationEntitled).length,
          total: entitlements.capabilities.length,
        })}
      </p>

      {CAPABILITY_MODULES.map((module) => {
        const items = entitlements.capabilities.filter((entry) => entry.module === module.key);
        if (items.length === 0) return null;

        return (
          <Collapsible
            key={module.key}
            title={module.name}
            description={module.description}
            aside={`${items.filter((entry) => entry.organizationEntitled).length} / ${items.length}`}
          >
            <MoreList className="divide-y divide-line" step={4}>
              {items.map((capability) => (
                <li key={capability.key} className="flex items-start justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-brand-text">{capability.name}</span>
                      {capability.sensitive ? (
                        <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning-text">
                          {t('capabilities.sensitive')}
                        </span>
                      ) : null}
                      {capability.destructive ? (
                        <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger">
                          {t('capabilities.destructive')}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted">{capability.description}</p>
                    {capability.organizationEntitled && capability.missingDependencies.length > 0 ? (
                      <p className="mt-1 text-[11px] text-warning-text">
                        {t('capabilities.missingDependencies', { dependencies: capability.missingDependencies.join(', ') })}
                      </p>
                    ) : null}
                  </div>
                  <label className="flex shrink-0 items-center gap-2 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={capability.organizationEntitled}
                      disabled={pendingKey === capability.key}
                      onChange={() => change.mutate(capability)}
                      aria-label={`Assign ${capability.name}`}
                      className="h-4 w-4 rounded border-line-strong"
                    />
                    {t('platform.enabled')}
                  </label>
                </li>
              ))}
            </MoreList>
          </Collapsible>
        );
      })}
    </div>
  );
}
