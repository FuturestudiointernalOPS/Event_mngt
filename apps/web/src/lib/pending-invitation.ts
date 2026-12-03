import { paths } from './paths';

/**
 * An invitation opened before the person could accept it. Creating an account and confirming
 * the address take them away from the invitation page: this brings them back after signing in,
 * even from the tab opened by the confirmation e-mail.
 */
const KEY = 'pending-invitation';
const LIFETIME_MS = 7 * 86_400_000;

export const invitationPath = (token: string, workspace = ''): string =>
  `${paths.invitation}?${new URLSearchParams(workspace ? { workspace, token } : { token }).toString()}`;

export function rememberInvitation(token: string, workspace = ''): void {
  localStorage.setItem(KEY, JSON.stringify({ path: invitationPath(token, workspace), at: Date.now() }));
}

export function forgetInvitation(): void {
  localStorage.removeItem(KEY);
}

export function pendingInvitationPath(): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { path?: string; at?: number } | null;
    if (!saved?.path?.startsWith(`${paths.invitation}?`) || Date.now() - (saved.at ?? 0) > LIFETIME_MS) return null;
    return saved.path;
  } catch {
    return null;
  }
}
