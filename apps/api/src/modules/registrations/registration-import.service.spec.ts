import { describe, expect, it, vi } from 'vitest';
import { RegistrationImportService } from './registration-import.service';

function setup(duplicateEmails: string[] = []) {
  const repository = {
    eventExists: vi.fn().mockResolvedValue({ id: 'e1' }),
    findPersonByEmail: vi.fn().mockResolvedValue(null),
    createPerson: vi.fn((_: unknown, data: { email: string }) => Promise.resolve({ id: data.email })),
    findDuplicate: vi.fn((_: unknown, __: string, ___: string, id: string) => Promise.resolve(duplicateEmails.includes(id) ? { id } : null)),
    findReference: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({ id: 'r1' }),
  };
  const badges = { issueForApproved: vi.fn().mockResolvedValue({ token: 't' }), notifyIssued: vi.fn() };
  const service = new RegistrationImportService(
    { withTenant: (work: (tx: unknown, tenant: unknown) => unknown) => work({}, { organizationId: 'org-1' }) } as never,
    repository as never,
    { formSnapshot: vi.fn().mockResolvedValue([]) } as never,
    { requireEnabled: vi.fn() } as never,
    badges as never,
    { record: vi.fn() } as never,
  );
  return { service, repository, badges };
}

const row = (email: string) => ({ email, firstName: 'Amina', lastName: 'Sow', answers: [] });

describe('RegistrationImportService', () => {
  it('creates approved, imported registrations inside the organisation and skips known people', async () => {
    const { service, repository } = setup(['b@example.org']);

    const outcomes = await service.import('e1', { rows: [row('A@example.org'), row('b@example.org')], sendBadges: false });

    expect(outcomes.map((outcome) => outcome.status)).toEqual(['CREATED', 'DUPLICATE']);
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.create.mock.calls[0]![1 as never]).toMatchObject({ organizationId: 'org-1', status: 'APPROVED', source: 'IMPORT' });
  });

  it('e-mails badges only when asked', async () => {
    const quiet = setup();
    await quiet.service.import('e1', { rows: [row('a@example.org')], sendBadges: false });
    expect(quiet.badges.notifyIssued).not.toHaveBeenCalled();

    const loud = setup();
    await loud.service.import('e1', { rows: [row('a@example.org')], sendBadges: true });
    expect(loud.badges.notifyIssued).toHaveBeenCalledTimes(1);
  });
});
