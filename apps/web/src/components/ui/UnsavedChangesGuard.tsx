import { paths } from '@/lib/paths';
import { useCallback, useEffect } from 'react';
import { useBlocker, type BlockerFunction } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { confirmAction } from '@/stores/feedback.store';

/**
 * Asks before throwing away what was typed: on navigation inside the app, and on reload or
 * tab closing (where the browser only allows its own wording). `when` is read at the moment
 * of leaving, so a form can switch it off just before navigating after a save.
 */
export function UnsavedChangesGuard({ when }: { when: () => boolean }): null {
  const { t } = useI18n();

  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname && nextLocation.pathname !== paths.login && when(),
    [when],
  );
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    void confirmAction({ title: t('ux.leave.title'), message: t('ux.leave.body'), confirmLabel: t('ux.leave.confirm'), danger: true }).then(
      (leave) => (leave ? blocker.proceed() : blocker.reset()),
    );
  }, [blocker, t]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => {
      if (when()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [when]);

  return null;
}
