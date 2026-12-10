import { describe, expect, it, vi } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { PermissionsService } from '../../modules/permissions/permissions.service';
import { AUDIT_ACTIONS } from '../audit/audit.actions';
import type { AuditService } from '../audit/audit.service';
import { TenantAccessGuard } from './tenant-access.guard';

function run(method: string, path: string, access: Record<string, unknown>) {
  const request = {
    method,
    path,
    params: { slug: 'acme' },
    user: { id: 'admin-1', isPlatformAdmin: true },
    ip: '10.0.0.1',
    requestId: 'req-1',
    tenant: undefined as unknown,
  };
  const record = vi.fn().mockResolvedValue(undefined);
  const guard = new TenantAccessGuard(
    { getAllAndOverride: () => 'slug' } as unknown as Reflector,
    { resolveTenantAccessBySlug: vi.fn().mockResolvedValue(access) } as unknown as PermissionsService,
    { record } as unknown as AuditService,
  );
  const context = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { allowed: guard.canActivate(context), record, request };
}

const SUPPORT = { organizationId: 'org-1', support: true };

describe('TenantAccessGuard support audit', () => {
  it('records the entry when a platform administrator opens a workspace', async () => {
    const { allowed, record } = run('GET', '/api/v1/workspaces/acme/me/capabilities', SUPPORT);
    await allowed;
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AUDIT_ACTIONS.platformSupportEntered,
        organizationId: 'org-1',
        actorUserId: 'admin-1',
      }),
    );
  });

  it('records every change they make, with the method and path', async () => {
    const { allowed, record } = run('POST', '/api/v1/workspaces/acme/events', SUPPORT);
    await allowed;
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AUDIT_ACTIONS.platformSupportAction,
        metadata: { method: 'POST', path: '/api/v1/workspaces/acme/events' },
      }),
    );
  });

  it('does not log plain reads, which would bury the trail', async () => {
    const { allowed, record } = run('GET', '/api/v1/workspaces/acme/events', SUPPORT);
    await allowed;
    expect(record).not.toHaveBeenCalled();
  });

  it('records nothing for an ordinary member', async () => {
    const { allowed, record } = run('POST', '/api/v1/workspaces/acme/events', { organizationId: 'org-1' });
    await allowed;
    expect(record).not.toHaveBeenCalled();
  });
});
