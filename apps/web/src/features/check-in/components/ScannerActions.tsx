import { useNavigate } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button, TextLink } from '@/components/ui/button';
import { paths } from '@/lib/paths';
import { authApi } from '@/services/auth.api';
import { useIsDoorStaff, useStaffEvents } from '../staff-access';
import { OtherWorkspaces } from './OtherWorkspaces';

/** Where the scanner leads: back to the event for organisers, out for a check-in agent. */
export function ScannerActions({ slug, eventRef }: { slug: string; eventRef: string }): JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const doorStaff = useIsDoorStaff(slug);
  const events = useStaffEvents(slug, doorStaff);

  if (!doorStaff) {
    return <TextLink to={paths.eventDoor(slug, eventRef)} className="text-sm text-white">{t('common.back')}</TextLink>;
  }

  async function signOut(): Promise<void> {
    await authApi.logout().catch(() => undefined);
    navigate(paths.login, { replace: true });
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <OtherWorkspaces slug={slug} className="text-white" />
      {(events.data?.items.length ?? 0) > 1 ? (
        <TextLink to={paths.workspace(slug)} className="text-sm text-white">{t('staff.homeTitle')}</TextLink>
      ) : null}
      <Button variant="secondary" size="sm" onClick={() => void signOut()}>{t('nav.signOut')}</Button>
    </div>
  );
}
