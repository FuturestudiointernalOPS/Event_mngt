import { describe, expect, it, vi } from 'vitest';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';
import { RegistrationsErasureRepository } from './registrations-erasure.repository';

/**
 * Regression: erasing a person cancelled their registration but left the badge ISSUED, so
 * the badge stayed counted as issued on the dashboard.
 */
describe('RegistrationsErasureRepository.erasePersonData', () => {
  it('revokes the badges of the erased registrations', async () => {
    const badgeUpdate = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      registration: {
        findMany: vi.fn().mockResolvedValue([{ id: 'r-1' }, { id: 'r-2' }]),
        updateMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
      registrationAnswer: { deleteMany: vi.fn() },
      consentRecord: { updateMany: vi.fn() },
      participantProfile: { findMany: vi.fn().mockResolvedValue([]), deleteMany: vi.fn() },
      innovation: { deleteMany: vi.fn() },
      badge: { updateMany: badgeUpdate },
      person: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    } as unknown as TenantPrismaClient;

    await new RegistrationsErasureRepository().erasePersonData(tx, 'org-1', 'person-1');

    expect(badgeUpdate).toHaveBeenCalledWith({
      where: { organizationId: 'org-1', registrationId: { in: ['r-1', 'r-2'] }, status: 'ISSUED' },
      data: { status: 'REVOKED', revokedAt: expect.any(Date) },
    });
  });
});

/** Regression: an erased person stayed listed as "[erased] [erased]". */
describe('RegistrationsErasureRepository.deletePerson', () => {
  it('removes the listing content and then the person, for good', async () => {
    const innovation = vi.fn();
    const person = vi.fn().mockResolvedValue({ count: 1 });
    const tx = { innovation: { deleteMany: innovation }, person: { deleteMany: person } } as unknown as TenantPrismaClient;

    await expect(new RegistrationsErasureRepository().deletePerson(tx, 'org-1', 'person-1')).resolves.toBe(1);

    expect(innovation).toHaveBeenCalledWith({
      where: { organizationId: 'org-1', participantProfile: { registration: { personId: 'person-1' } } },
    });
    expect(person).toHaveBeenCalledWith({ where: { id: 'person-1', organizationId: 'org-1' } });
  });
});
