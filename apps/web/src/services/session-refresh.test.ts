import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CSRF_COOKIE } from '@event-platform/shared';
import { useSessionStore } from '@/stores/session.store';
import { refreshSession } from './api-client';
import { bootstrapSession } from './auth.api';

const ok = () => new Response(JSON.stringify({ data: { accessToken: 'fresh' } }), { status: 200 });

describe('refreshSession', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.cookie = `${CSRF_COOKIE}=abc`;
    localStorage.clear();
    useSessionStore.setState({ status: 'authenticated', accessToken: 'old' });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('survives an API restart (regression: signed out at every code change)', async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(ok());
    vi.stubGlobal('fetch', fetch);

    const result = refreshSession();
    await vi.runAllTimersAsync();

    await expect(result).resolves.toBe(true);
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'fresh' });
  });

  it('signs out when the API refuses the session, without retrying', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('', { status: 401 }));
    vi.stubGlobal('fetch', fetch);

    await expect(refreshSession()).resolves.toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(useSessionStore.getState().status).toBe('anonymous');
  });

  it('keeps the session when the account cannot be read for a moment (regression)', async () => {
    const me = { data: { user: { id: 'u1' }, memberships: [] } };
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(ok())
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(JSON.stringify(me), { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    const done = bootstrapSession();
    await vi.runAllTimersAsync();
    await done;

    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', sessionReady: true });
  });

  it('does not take too many requests for the end of the session (regression)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('', { status: 429 })).mockResolvedValueOnce(ok()));

    const result = refreshSession();
    await vi.runAllTimersAsync();

    await expect(result).resolves.toBe(true);
  });

  it('waits for the refresh a reloaded page left running before sending another (regression)', async () => {
    localStorage.setItem('session-refresh-pending', JSON.stringify({ csrfToken: 'abc', at: Date.now() }));
    const fetch = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal('fetch', fetch);

    const result = refreshSession();
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetch).not.toHaveBeenCalled();

    // The earlier answer arrives and replaces the cookies.
    document.cookie = `${CSRF_COOKIE}=next`;
    await vi.advanceTimersByTimeAsync(400);

    await expect(result).resolves.toBe(true);
    expect(fetch.mock.calls[0]![1]).toMatchObject({ keepalive: true, headers: { 'x-csrf-token': 'next' } });
  });
});
