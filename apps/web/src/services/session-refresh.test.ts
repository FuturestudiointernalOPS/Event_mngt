import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CSRF_COOKIE } from '@event-platform/shared';
import { useSessionStore } from '@/stores/session.store';
import { refreshSession } from './api-client';

const ok = () => new Response(JSON.stringify({ data: { accessToken: 'fresh' } }), { status: 200 });

describe('refreshSession', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.cookie = `${CSRF_COOKIE}=abc`;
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
});
