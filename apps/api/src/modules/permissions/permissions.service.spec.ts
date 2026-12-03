import { describe, expect, it, vi } from 'vitest';
import { AppException } from '../../common/app-exception';
import type { TenantTransactionService } from '../../database/tenant-transaction.service';
import { PermissionsService } from './permissions.service';

const MEMBER_DENIED = AppException.forbidden('membership_required', 'No access.');

function build(opts: { memberAccess?: 'deny' | 'ok'; organization?: unknown }) {
  const withUserScope = vi.fn(async () => {
    if (opts.memberAccess === 'ok') {
      return { organizationId: 'org-1', membershipId: 'm-1', roleKey: 'organisation_admin', capabilities: ['events.view'], organizationCapabilities: [], roleCapabilities: [], directCapabilities: [], permissions: [] };
    }
    throw MEMBER_DENIED;
  });
  const withPlatformAdmin = vi.fn(async (_user: string, fn: (tx: unknown) => unknown) =>
    fn({ organization: { findFirst: vi.fn().mockResolvedValue(opts.organization ?? null) } }),
  );
  const service = new PermissionsService({ withUserScope, withPlatformAdmin } as unknown as TenantTransactionService, { eventsOfMember: vi.fn().mockResolvedValue([]) } as never);
  return { service, withPlatformAdmin };
}

describe('PermissionsService.resolveTenantAccessBySlug', () => {
  it('lets a platform administrator who is not a member in as support', async () => {
    const { service, withPlatformAdmin } = build({
      organization: { id: 'org-9', capabilities: [{ capabilityKey: 'events.view' }, { capabilityKey: 'events.create' }] },
    });
    const access = await service.resolveTenantAccessBySlug('admin-1', 'acme', true);

    expect(withPlatformAdmin).toHaveBeenCalledWith('admin-1', expect.any(Function));
    expect(access.support).toBe(true);
    expect(access.organizationId).toBe('org-9');
  });

  it('keeps a member on their own role, never on support access', async () => {
    const { service, withPlatformAdmin } = build({ memberAccess: 'ok' });
    const access = await service.resolveTenantAccessBySlug('admin-1', 'acme', true);

    expect(access.support).toBeUndefined();
    expect(access.roleKey).toBe('organisation_admin');
    expect(withPlatformAdmin).not.toHaveBeenCalled();
  });

  it('still refuses anyone who is not a platform administrator', async () => {
    const { service, withPlatformAdmin } = build({ organization: { id: 'org-9', capabilities: [] } });

    await expect(service.resolveTenantAccessBySlug('user-1', 'acme', false)).rejects.toMatchObject({
      code: 'membership_required',
    });
    expect(withPlatformAdmin).not.toHaveBeenCalled();
  });

  it('answers an unknown workspace like an inaccessible one, even for a platform administrator', async () => {
    const { service } = build({ organization: null });

    await expect(service.resolveTenantAccessBySlug('admin-1', 'ghost', true)).rejects.toMatchObject({
      code: 'membership_required',
    });
  });
});
