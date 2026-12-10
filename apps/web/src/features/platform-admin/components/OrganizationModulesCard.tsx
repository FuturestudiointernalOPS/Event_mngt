import { MoreList } from '@/components/ui/MoreList';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ALWAYS_ON_MODULE_KEYS, MODULE_REGISTRY, resolveDependencies } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Pill, Section } from '@/components/ui/section';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import type { TranslationKey } from '@/lib/i18n';
import { platformApi } from '@/services/platform.api';
import { toggleModule } from './module-selection';

const MODULES = MODULE_REGISTRY.filter((entry) => !ALWAYS_ON_MODULE_KEYS.includes(entry.key));

/** The modules an organisation has. One choice, applied to all of its events. */
export function OrganizationModulesCard({ organizationId }: { organizationId: string }): JSX.Element {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const key = ['platform', 'modules', organizationId];

  const query = useQuery({ queryKey: key, queryFn: () => platformApi.modules(organizationId), retry: false });
  const save = useMutation({
    mutationFn: (modules: string[]) => platformApi.setModules(organizationId, modules),
    onSuccess: (data) => queryClient.setQueryData(key, data),
  });

  if (query.isLoading) return <LoadingState label={t('common.loading')} />;
  if (query.isError || !query.data) {
    return <ErrorState title={t('common.error')} message={errorMessage(query.error, t('common.error'))} onRetry={() => void query.refetch()} retryLabel={t('common.retry')} />;
  }

  const selected = query.data.modules;

  return (
    <Section title={t('plat.modules.title')}>
      <p className="mb-3 text-sm text-muted">{t('plat.modules.hint')}</p>
      {save.isError ? <p role="alert" className="mb-3 text-sm font-medium text-danger">{errorMessage(save.error, t('common.error'))}</p> : null}
      <MoreList className="divide-y divide-line">
        {MODULES.map((entry) => {
          const on = selected.includes(entry.key);
          const needs = resolveDependencies(entry.key).filter((k) => k !== entry.key && !ALWAYS_ON_MODULE_KEYS.includes(k));
          return (
            <li key={entry.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 max-w-xl">
                <p className="flex items-center gap-2 text-sm font-medium text-brand-text">
                  {t(`module.name.${entry.key}` as TranslationKey)} {on ? <Pill tone="success">{t('plat.modules.on')}</Pill> : null}
                </p>
                <p className="text-xs text-muted">{entry.summary}</p>
                {needs.length > 0 ? <p className="mt-1 text-xs text-muted">{t('event.requires')}: {needs.map((k) => t(`module.name.${k}` as TranslationKey)).join(', ')}</p> : null}
              </div>
              <Button size="sm" variant={on ? 'outline' : 'primary'} disabled={save.isPending} aria-label={`${on ? t('event.disable') : t('event.enable')} ${t(`module.name.${entry.key}` as TranslationKey)}`} onClick={() => save.mutate(toggleModule(selected, entry.key))}>
                {on ? t('event.disable') : t('event.enable')}
              </Button>
            </li>
          );
        })}
      </MoreList>
    </Section>
  );
}
