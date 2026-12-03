import { CSRF_COOKIE } from '@event-platform/shared';
import { readCookie } from '../lib/cookies';

/**
 * A page that reloads while it is refreshing leaves that request running (`keepalive`). The
 * next page must wait for its new cookies: sending the old token again looks like theft to
 * the API, which then ends every session.
 */
const KEY = 'session-refresh-pending';
const WAIT_MS = 10_000;
const STEP_MS = 200;

export const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export function markRefresh(csrfToken: string): void {
  localStorage.setItem(KEY, JSON.stringify({ csrfToken, at: Date.now() }));
}

export function settleRefresh(): void {
  localStorage.removeItem(KEY);
}

/** Resolves once the cookies of an unanswered refresh have arrived, or it is too old to come. */
export async function previousRefreshSettled(): Promise<void> {
  const raw = localStorage.getItem(KEY);
  if (!raw) return;
  const left = JSON.parse(raw) as { csrfToken: string; at: number };

  // The CSRF cookie changes with every refresh: a new value means the answer is in.
  while (readCookie(CSRF_COOKIE) === left.csrfToken && Date.now() - left.at < WAIT_MS) {
    await pause(STEP_MS);
  }
  settleRefresh();
}
