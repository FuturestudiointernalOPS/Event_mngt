import { useState } from 'react';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button, LinkButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { paths } from '@/lib/paths';
import type { EventOutletContext } from '../pages/EventLayout';
import { StaffPanel } from './StaffPanel';

/** The one way into check-in from an event: its agents in a pop-up, and the attendance page. */
export function CheckInButton(props: EventOutletContext): JSX.Element | null {
  const { slug, event, can } = props;
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const staff = can(CAPABILITY_KEYS.organizationViewMembers);
  const attendance = event.enabledModules.includes('checkin') && can(CAPABILITY_KEYS.checkInView);
  if (!staff && !attendance) return null;

  return (
    <>
      <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>{t('event.tab.checkin')}</Button>
      {open ? (
        <Modal title={t('event.tab.checkin')} closeLabel={t('staff.close')} onClose={() => setOpen(false)}>
          {attendance ? <LinkButton to={paths.eventDoor(slug, event.slug)} variant="outline" size="sm">{t('staff.attendance')}</LinkButton> : null}
          {staff ? <StaffPanel {...props} /> : null}
        </Modal>
      ) : null}
    </>
  );
}
