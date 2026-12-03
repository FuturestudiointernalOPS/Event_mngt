import { paths } from '@/lib/paths';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from '@/components/ui/states';
import { useSessionStore } from '@/stores/session.store';

/**
 * Client-side route protection. This is convenience only: the API authorises every
 * request independently, so bypassing the UI grants nothing.
 */
export function RequireAuth({ children }: { children: ReactNode }): JSX.Element {
  const status = useSessionStore((state) => state.status);
  const sessionReady = useSessionStore((state) => state.sessionReady);
  const { pathname, search } = useLocation();

  if (!sessionReady) {
    return <LoadingState />;
  }

  if (status !== 'authenticated') {
    // Remember where they were going: signing in brings them back there.
    return <Navigate to={`${paths.login}?next=${encodeURIComponent(pathname + search)}`} replace />;
  }

  return <>{children}</>;
}
