import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Replays a short enter animation whenever `routeKey` changes (the current path by default),
 * so moving between screens feels continuous instead of snapping.
 */
export function PageTransition({ children, routeKey }: { children: ReactNode; routeKey?: string }): JSX.Element {
  const { pathname } = useLocation();
  return (
    <div key={routeKey ?? pathname} className="page-enter">
      {children}
    </div>
  );
}
