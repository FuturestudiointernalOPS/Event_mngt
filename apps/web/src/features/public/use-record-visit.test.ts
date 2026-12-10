import { afterEach, describe, expect, it } from 'vitest';
import { visitorId } from './use-record-visit';

describe('visitorId', () => {
  afterEach(() => localStorage.clear());

  it('stays the same for one browser, so coming back is not a new visitor', () => {
    const first = visitorId();
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(visitorId()).toBe(first);
  });
});
