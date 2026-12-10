import {
  API_PATHS,
  CSRF_COOKIE,
  CSRF_TOKEN_HEADER,
  type ApiEnvelope,
  type ApiError as ApiErrorBody,
  type RefreshResponse,
} from '@event-platform/shared';
import { reachableUploads } from '../lib/api-url';
import { readCookie } from '../lib/cookies';
import { env } from '../lib/env';
import { useSessionStore } from '../stores/session.store';
import { markRefresh, pause, previousRefreshSettled, settleRefresh } from './refresh-handover';

/** Normalised failure thrown by the client. Services and pages catch this type. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Silent session recovery. Concurrent 401s share one refresh request, so a burst of
 * failing queries does not rotate the refresh token several times.
 */
export function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = oneTabAtATime(performRefresh).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/**
 * Tabs share the refresh cookie. Two of them refreshing together would present the same
 * token twice, which the API treats as theft and answers by ending every session.
 */
function oneTabAtATime(task: () => Promise<boolean>): Promise<boolean> {
  return navigator.locks ? navigator.locks.request('session-refresh', task) : task();
}

/** Waits between attempts while the API cannot be reached (restart, network blip). */
const RETRY_DELAYS_MS = [500, 1000, 2000, 3000, 5000, 8000, 10000, 10000];

/** A server error, or too many requests: neither says anything about the session. */
const isPassing = (status: number): boolean => status >= 500 || status === 429;

/** Runs a read again while the API cannot answer it; a refusal is thrown at once. */
export async function whileUnreachable<T>(task: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined || (error instanceof ApiRequestError && !isPassing(error.status))) {
        throw error;
      }
      await pause(delay);
    }
  }
}

async function performRefresh(): Promise<boolean> {
  await previousRefreshSettled();

  for (let attempt = 0; ; attempt += 1) {
    // Read on every attempt: another tab may have rotated the cookies meanwhile.
    const csrfToken = readCookie(CSRF_COOKIE);

    if (!csrfToken) {
      return false;
    }

    try {
      markRefresh(csrfToken);
      const response = await fetch(`${env.apiUrl}${API_PATHS.auth.refresh}`, {
        method: 'POST',
        credentials: 'include',
        // Finishes, and stores its new cookies, even if the page reloads meanwhile.
        keepalive: true,
        headers: { [CSRF_TOKEN_HEADER]: csrfToken },
      });
      settleRefresh();

      if (response.ok) {
        const payload = (await response.json()) as ApiEnvelope<RefreshResponse>;
        useSessionStore.getState().setAccessToken(payload.data.accessToken);
        return true;
      }

      // Only a refusal ends the session.
      if (!isPassing(response.status)) {
        useSessionStore.getState().clear();
        return false;
      }
    } catch {
      settleRefresh();
      // Unreachable: try again below.
    }

    const delay = RETRY_DELAYS_MS[attempt];

    if (delay === undefined) {
      return false;
    }

    await pause(delay);
  }
}

/**
 * The only way the UI talks to the API. Unwraps the `{ data, meta }` envelope and
 * retries once after a successful refresh.
 */
export function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  return sendEnvelope<T>(path, options, true).then((envelope) => envelope.data);
}

/**
 * Paginated endpoints need `meta.pagination`, so the envelope is returned intact.
 */
export function apiRequestWithMeta<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiEnvelope<T>> {
  return sendEnvelope<T>(path, options, true);
}

async function sendEnvelope<T>(
  path: string,
  options: ApiRequestOptions,
  allowRetry: boolean,
): Promise<ApiEnvelope<T>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const accessToken = useSessionStore.getState().accessToken;
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${env.apiUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    credentials: 'include',
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (response.status === 401 && allowRetry && !path.includes('/auth/refresh')) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return sendEnvelope<T>(path, options, false);
    }
  }

  if (response.status === 204) {
    return { data: undefined as T, meta: { requestId: '', timestamp: '' } };
  }

  const text = await response.text();
  let payload: unknown = null;

  if (text.length > 0) {
    try {
      payload = JSON.parse(reachableUploads(text, env.apiUrl));
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const body = payload as ApiErrorBody | null;
    throw new ApiRequestError(
      response.status,
      body?.error.code ?? 'request_failed',
      body?.error.message ?? 'The request could not be completed.',
      body?.error.details,
    );
  }

  return payload as ApiEnvelope<T>;
}
