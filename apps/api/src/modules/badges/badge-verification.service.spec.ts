import { describe, expect, it, vi } from 'vitest';
import { BadgeVerificationService } from './badge-verification.service';
import { hashBadgeToken } from './badge.tokens';

function setup(row: unknown) {
  const repository = { findByCode: vi.fn().mockResolvedValue(row) };
  const transaction = {
    withTenant: vi.fn((callback: (tx: unknown, tenant: unknown) => unknown) => callback({}, { organizationId: 'org-1' })),
  };
  return { repository, service: new BadgeVerificationService(transaction as never, repository as never) };
}

describe('BadgeVerificationService.describe', () => {
  it('names the holder and the event, looking only inside the organisation, by hash', async () => {
    const { service, repository } = setup({
      status: 'ISSUED',
      registration: { reference: 'EP-1', status: 'APPROVED', person: { firstName: 'Ama', lastName: 'K' }, category: null },
      event: { id: 'e1', name: 'Expo', startsAt: new Date('2027-01-01T09:00:00Z'), venueName: 'Hall A' },
    });

    const result = await service.describe('ep-badge:secret');

    expect(repository.findByCode).toHaveBeenCalledWith({}, 'org-1', { tokenHash: hashBadgeToken('secret') });
    expect(result.badge).toMatchObject({ displayName: 'Ama K', event: { name: 'Expo', venueName: 'Hall A' } });
  });

  it('reports an unknown code as not found', async () => {
    await expect(setup(null).service.describe('nonsense')).resolves.toEqual({ found: false, badge: null });
  });
});

describe('BadgeVerificationService.verifyForEventInTransaction', () => {
  it('accepts what a scanner reads (regression: every real QR code was "Badge not found")', async () => {
    const repository = { verifyForEvent: vi.fn().mockResolvedValue(null) };
    const service = new BadgeVerificationService({} as never, repository as never);

    await service.verifyForEventInTransaction({} as never, 'org-1', 'e1', 'ep-badge:secret');
    await service.verifyForEventInTransaction({} as never, 'org-1', 'e1', 'secret');

    expect(repository.verifyForEvent.mock.calls.map((call) => call[3])).toEqual([
      hashBadgeToken('secret'),
      hashBadgeToken('secret'),
    ]);
  });

  it('accepts the reference printed on the badge (regression: typing it said "Invalid badge")', async () => {
    const repository = { verifyForEvent: vi.fn(), verifyForReference: vi.fn().mockResolvedValue(null) };
    const service = new BadgeVerificationService({} as never, repository as never);

    for (const typed of ['EP-7WMZ3W', ' ep7wmz3w ']) {
      await service.verifyForEventInTransaction({} as never, 'org-1', 'e1', typed);
    }

    expect(repository.verifyForReference.mock.calls.map((call) => call.slice(1))).toEqual([
      ['org-1', 'e1', 'EP-7WMZ3W'],
      ['org-1', 'e1', 'EP-7WMZ3W'],
    ]);
    expect(repository.verifyForEvent).not.toHaveBeenCalled();
  });
});
