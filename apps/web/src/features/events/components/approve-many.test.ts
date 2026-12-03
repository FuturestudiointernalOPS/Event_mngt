import { describe, expect, it, vi } from 'vitest';
import { approveMany } from './approve-many';

describe('approveMany', () => {
  it('keeps going after a refusal and reports what failed', async () => {
    const approve = vi.fn((id: string) => (id === 'b' ? Promise.reject(new Error('full')) : Promise.resolve()));

    await expect(approveMany(['a', 'b', 'c'], approve)).resolves.toEqual({ approved: 2, failed: ['b'] });
    expect(approve).toHaveBeenCalledTimes(3);
  });
});
