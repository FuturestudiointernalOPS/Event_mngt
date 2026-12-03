import { describe, expect, it, vi } from 'vitest';
import { updateAccountProfileSchema } from '@event-platform/shared';
import { AccountProfileService } from './account-profile.service';

const empty = { displayName: 'Awa', companyName: null, jobTitle: null, sector: null, phone: null, country: null, city: null, bio: null, websiteUrl: null, goal: null, profileCompletedAt: null };
const input = { displayName: 'Awa Koné', companyName: 'AgriTech', jobTitle: 'CEO', sector: '', phone: '+229 00', country: 'Bénin', city: 'Cotonou', bio: '', websiteUrl: '', goal: 'BOTH' as const };

function setup(row: Record<string, unknown>) {
  const update = vi.fn().mockImplementation(({ data }) => Promise.resolve({ ...row, ...data }));
  const prisma = { user: { findUniqueOrThrow: vi.fn().mockResolvedValue(row), update } };
  return { service: new AccountProfileService(prisma as never), update };
}

describe('AccountProfileService', () => {
  it('marks a new account as described the first time it is saved', async () => {
    const { service, update } = setup(empty);

    const saved = await service.save('u1', updateAccountProfileSchema.parse(input));

    expect(update.mock.calls[0]![0]).toMatchObject({ where: { id: 'u1' }, data: { companyName: 'AgriTech', sector: null, websiteUrl: null } });
    expect(saved.completed).toBe(true);
  });

  it('keeps the first completion date on later edits', async () => {
    const first = new Date('2026-01-01T00:00:00Z');
    const { service, update } = setup({ ...empty, profileCompletedAt: first });

    await service.save('u1', updateAccountProfileSchema.parse(input));

    expect(update.mock.calls[0]![0].data.profileCompletedAt).toBe(first);
  });

  it('refuses a missing company and a link that is not a web address', () => {
    expect(updateAccountProfileSchema.safeParse({ ...input, companyName: ' ' }).success).toBe(false);
    expect(updateAccountProfileSchema.safeParse({ ...input, websiteUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(updateAccountProfileSchema.safeParse({ ...input, websiteUrl: 'https://example.org' }).success).toBe(true);
  });
});
