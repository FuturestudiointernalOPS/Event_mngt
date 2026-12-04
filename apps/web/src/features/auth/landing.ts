import { preferredSeat } from '@/features/check-in/staff-access';
import { paths } from '@/lib/paths';
import { useSessionStore } from '@/stores/session.store';

/** Where a signed-in person lands: the platform console for a platform admin, else their workspace, else onboarding. */
export function landingFor(workspaceSlug: string | undefined, isPlatformAdmin: boolean): string {
  if (isPlatformAdmin) return paths.platform;
  return workspaceSlug ? paths.workspace(workspaceSlug) : paths.onboarding;
}

/** A requested page, unless this account cannot open it: then their own landing page. */
export function reachable(next: string | null, landing: string, isPlatformAdmin: boolean): string {
  if (!next) return landing;
  const console = next === paths.platform || next.startsWith(`${paths.platform}?`) || next.startsWith(`${paths.platform}/`);
  return console && !isPlatformAdmin ? landing : next;
}

/** False while the session saved in the browser is still being checked. */
export const useSessionKnown = (): boolean => useSessionStore((state) => state.sessionReady);

/** The signed-in person's own space; null for a visitor. */
export function useMySpace(): string | null {
  const signedIn = useSessionStore((state) => state.status === 'authenticated');
  const slug = useSessionStore((state) => preferredSeat(state.memberships)?.organizationSlug);
  const isPlatformAdmin = useSessionStore((state) => state.user?.isPlatformAdmin === true);
  return signedIn ? landingFor(slug, isPlatformAdmin) : null;
}
