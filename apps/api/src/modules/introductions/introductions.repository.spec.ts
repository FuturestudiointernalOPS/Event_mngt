import { describe, expect, it, vi } from 'vitest';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';
import { IntroductionsRepository } from './introductions.repository';

/**
 * Regression: the transition used to hand its whole input (including the request update's
 * `data`) to the history insert, which Prisma refuses, so every staff action on a request
 * ended in a 500. The service specs mock the repository and could not see it.
 */
describe('IntroductionsRepository.transition', () => {
  it('writes the history row without the update payload', async () => {
    const update = vi.fn().mockResolvedValue({ id: 'req-1' });
    const create = vi.fn().mockResolvedValue({});
    const tx = {
      introductionRequest: { update },
      introductionStatusHistory: { create },
    } as unknown as TenantPrismaClient;

    await new IntroductionsRepository().transition(tx, {
      organizationId: 'org-1',
      eventId: 'event-1',
      requestId: 'req-1',
      fromStatus: 'REQUESTED',
      toStatus: 'ASSIGNED',
      actorUserId: 'user-1',
      note: null,
      data: { status: 'ASSIGNED', assignedToUserId: 'user-1' },
    });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'ASSIGNED', assignedToUserId: 'user-1' } }),
    );
    const written = create.mock.calls[0]?.[0].data as Record<string, unknown>;
    expect(written).not.toHaveProperty('data');
    expect(written).toEqual({
      organizationId: 'org-1',
      eventId: 'event-1',
      requestId: 'req-1',
      fromStatus: 'REQUESTED',
      toStatus: 'ASSIGNED',
      actorUserId: 'user-1',
      note: null,
    });
  });
});
