import { describe, expect, it } from 'vitest';
import { poolOptions } from './pool-options';

describe('poolOptions', () => {
  it('keeps idle connections far longer than the 10 second driver default', () => {
    const options = poolOptions('postgresql://example');

    expect(options.connectionString).toBe('postgresql://example');
    expect(options.idleTimeoutMillis).toBeGreaterThanOrEqual(60_000);
    expect(options.keepAlive).toBe(true);
  });
});
