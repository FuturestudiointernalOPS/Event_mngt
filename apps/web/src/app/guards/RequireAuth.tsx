import { paths } from '@/lib/paths';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from '@/components/ui/states';
import { isDoorOnlyAccount } from '@/features/check-in/staff-access';
import { useSessionStore } from '@/stores/session.store';

/**
 * Client-side route protection. This is convenience only: the API authorises every
 * request independently, so bypassing the UI grants nothing.
 */
export function RequireAuth({ children }: { children: ReactNode }): JSX.Element {
  const status = useSessionStore((state) => state.status);
  const sessionReady = useSessionStore((state) => state.sessionReady);
  // A check-in agent only scans: no "tell us about yourself" for them.
  const unknown = useSessionStore((state) => state.user?.profileCompleted === false && !isDoorOnlyAccount(state.memberships));
  const { pathname, search } = useLocation();

  if (!sessionReady) {
    return <LoadingState />;
  }

  if (status !== 'authenticated') {
    // Remember where they were going: signing in brings them back there.
    return <Navigate to={`${paths.login}?next=${encodeURIComponent(pathname + search)}`} replace />;
  }

  // A new account first says who it is, then carries on to where it was going.
  if (unknown && pathname !== paths.completeProfile) {
    return <Navigate to={`${paths.completeProfile}?next=${encodeURIComponent(pathname + search)}`} replace />;
  }

  return <>{children}</>;
}
