import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUDIT_ACTIONS } from '../audit/audit.actions';
import { AuditService } from '../audit/audit.service';
import { assertEventInScope } from '../access/event-scope';
import { PermissionsService } from '../../modules/permissions/permissions.service';
import { AppException } from '../app-exception';
import {
  TENANT_SCOPE_KEY,
  TenantScopeSource,
} from '../decorators/tenant-scoped.decorator';
import type { AuthenticatedRequest } from '../types/authenticated-request';

/**
 * Resolves the tenant from a verified membership.
 *
 * The workspace is identified by the route parameter stated in @TenantScoped().
 * An organization identifier supplied in a body, query string or client header is
 * ignored: see docs/03-tenant-isolation-and-rls.md.
 */
@Injectable()
export class TenantAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionsService: PermissionsService,
    private readonly audit: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const source = this.reflector.getAllAndOverride<TenantScopeSource | undefined>(
      TENANT_SCOPE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!source) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!request.user) {
      throw AppException.unauthorized('unauthorized', 'Sign in to continue.');
    }

    const identifier = request.params[source];

    if (typeof identifier !== 'string' || identifier.length === 0) {
      throw AppException.badRequest(
        'tenant_not_resolved',
        'The workspace identifier is missing from the request.',
      );
    }

    request.tenant =
      source === 'slug'
        ? await this.permissionsService.resolveTenantAccessBySlug(
            request.user.id,
            identifier,
            request.user.isPlatformAdmin === true,
          )
        : await this.permissionsService.resolveTenantAccessById(request.user.id, identifier);

    assertEventInScope(request.tenant, request.params?.eventId);

    if (request.tenant.support) {
      await this.auditSupport(request);
    }

    return true;
  }

  /**
   * A platform administrator inside a customer's workspace is recorded in that organisation's
   * own log: the entry (the workspace opening) and every change they make. Plain reads inside
   * the workspace are not logged one by one, to keep the trail readable.
   */
  private async auditSupport(request: AuthenticatedRequest): Promise<void> {
    const tenant = request.tenant;
    const user = request.user;
    if (!tenant || !user) return;

    const path = request.path;
    // The workspace screen reads this first on every opening (the context route is public).
    const isEntry = request.method === 'GET' && path.endsWith('/me/capabilities');
    if (!isEntry && request.method === 'GET') return;

    await this.audit.record({
      action: isEntry ? AUDIT_ACTIONS.platformSupportEntered : AUDIT_ACTIONS.platformSupportAction,
      targetType: 'organization',
      targetId: tenant.organizationId,
      organizationId: tenant.organizationId,
      actorUserId: user.id,
      metadata: isEntry ? undefined : { method: request.method, path },
      ipAddress: request.ip ?? null,
      requestId: request.requestId ?? null,
    });
  }
}
