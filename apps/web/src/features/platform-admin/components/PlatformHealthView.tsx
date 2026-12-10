import { useQuery } from '@tanstack/react-query';
import { API_PATHS } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Pill, Section, type PillTone } from '@/components/ui/section';
import { apiRequest } from '@/services/api-client';

const REFRESH_MS = 30_000;

/** Whether the API answers and reaches its database, from the two public health routes. */
export function PlatformHealthView(): JSX.Element {
  const { t } = useI18n();
  const api = useQuery({ queryKey: ['health', 'live'], queryFn: () => apiRequest(API_PATHS.health), retry: false, refetchInterval: REFRESH_MS });
  const database = useQuery({ queryKey: ['health', 'ready'], queryFn: () => apiRequest(API_PATHS.healthReady), retry: false, refetchInterval: REFRESH_MS });

  const state = (query: { isLoading: boolean; isError: boolean }): { tone: PillTone; label: string } => {
    if (query.isLoading) return { tone: 'neutral', label: t('common.loading') };
    return query.isError ? { tone: 'danger', label: t('health.down') } : { tone: 'success', label: t('health.up') };
  };

  const rows = [
    { name: t('health.api'), ...state(api) },
    { name: t('health.database'), ...state(database) },
  ];

  return (
    <Section
      title={t('health.title')}
      actions={
        <Button size="sm" variant="outline" onClick={() => { void api.refetch(); void database.refetch(); }}>
          {t('health.check')}
        </Button>
      }
    >
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <span className="font-semibold">{row.name}</span>
            <Pill tone={row.tone}>{row.label}</Pill>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">{t('health.scope')}</p>
    </Section>
  );
}
