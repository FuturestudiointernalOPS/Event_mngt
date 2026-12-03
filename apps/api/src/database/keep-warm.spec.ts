import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepWarm } from './keep-warm';

describe('keepWarm', () => {
  afterEach(() => vi.useRealTimers());

  it('opens several connections at once, keeps pinging them and stops on request', async () => {
    vi.useFakeTimers();
    const ping = vi.fn().mockRejectedValue(new Error('down'));
    const stop = keepWarm(ping);
    expect(ping).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(4 * 60_000);
    expect(ping).toHaveBeenCalledTimes(6);
    stop();
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(ping).toHaveBeenCalledTimes(6);
  });
});
