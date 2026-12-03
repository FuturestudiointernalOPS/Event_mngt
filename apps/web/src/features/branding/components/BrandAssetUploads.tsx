import { notify } from '@/stores/feedback.store';
import { useQueryClient } from '@tanstack/react-query';
import type { Branding } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { ImagePicker } from '@/components/ui/ImagePicker';
import { queryKeys } from '@/lib/query-keys';
import { staffOpsApi } from '@/services/staff-ops.api';

const KINDS = [
  { kind: 'logo', label: 'branding.logo', current: 'logoUrl', accept: undefined },
  { kind: 'logo-dark', label: 'branding.logoDark', current: 'logoDarkUrl', accept: undefined },
  { kind: 'favicon', label: 'branding.favicon', current: 'faviconUrl', accept: 'image/png,image/jpeg,image/webp,image/x-icon' },
] as const;

/** Logo, dark logo and favicon: pick or replace; the server inspects the real file type and size. */
export function BrandAssetUploads({ slug, branding }: { slug: string; branding: Branding }): JSX.Element {
  const { t } = useI18n();
  const queryClient = useQueryClient();

  async function upload(kind: (typeof KINDS)[number]['kind'], file: File): Promise<void> {
    await staffOpsApi.uploadBrandAsset(slug, kind, file);
    notify(t('ux.imageSaved'));
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaceBranding(slug) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaceContext(slug) });
  }

  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {KINDS.map(({ kind, label, current, accept }) => (
        <ImagePicker
          key={kind}
          label={t(label)}
          currentUrl={branding[current]}
          accept={accept}
          onSelect={(file) => upload(kind, file)}
        />
      ))}
    </div>
  );
}
