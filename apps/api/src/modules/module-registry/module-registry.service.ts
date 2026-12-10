import { Injectable } from '@nestjs/common';
import {
  getModuleDefinition,
  validateModuleSettings,
  type EventModule,
  type ModuleCatalogueEntry,
  type OrganizationModules,
  type UpdateOrganizationModulesRequest,
} from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { AUDIT_ACTIONS } from '../../common/audit/audit.actions';
import { AuditService } from '../../common/audit/audit.service';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';
import { toCatalogue, toEventModules } from './module-registry.mapper';
import { ModuleRegistryRepository } from './module-registry.repository';
import { assertOrganizationModules, TOGGLEABLE_MODULE_KEYS } from './module-registry.rules';

/**
 * Event modules: read by staff, chosen per organisation by a platform administrator.
 *
 * The events of an organisation are updated in one transaction: a half-applied change
 * (module on, its dependency off) would leave events in a state no UI could explain.
 */
@Injectable()
export class ModuleRegistryService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly repository: ModuleRegistryRepository,
    private readonly audit: AuditService,
  ) {}

  catalogue(): ModuleCatalogueEntry[] {
    return toCatalogue();
  }

  /**
   * Feature gate for a route whose module must be on. Unlike `requireEnabledSettings`,
   * this reports the refusal as `module_not_enabled` because the caller is staff and
   * may legitimately see that the event exists.
   */
  async requireEnabled(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    moduleKey: string,
  ): Promise<Record<string, unknown>> {
    const row = await this.repository.findModuleRow(
      tx,
      organizationId,
      eventId,
      moduleKey,
    );

    if (!row || !row.enabled) {
      throw AppException.unprocessable(
        'module_not_enabled',
        `The "${moduleKey}" module is not enabled for this event.`,
      );
    }

    return effectiveSettings(moduleKey, row.settings);
  }

  /**
   * Effective settings for an enabled module, for features in other modules (R10).
   *
   * Runs inside the caller's tenant transaction so the caller keeps one boundary. A
   * module that is missing or disabled is reported exactly like a missing event, so a
   * closed registration page cannot be used to probe an event's existence.
   */
  async requireEnabledSettings(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    moduleKey: string,
  ): Promise<Record<string, unknown>> {
    const row = await this.repository.findModuleRow(
      tx,
      organizationId,
      eventId,
      moduleKey,
    );

    if (!row || !row.enabled) {
      throw AppException.notFound('not_found', 'Event not found.');
    }

    return effectiveSettings(moduleKey, row.settings);
  }

  list(eventId: string): Promise<EventModule[]> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      await this.assertEvent(tx, tenant.organizationId, eventId);
      const rows = await this.repository.listRows(tx, tenant.organizationId, eventId);
      return toEventModules(rows);
    });
  }

  organizationModules(organizationId: string, actorUserId: string): Promise<OrganizationModules> {
    return this.tenantTransaction.withPlatformAdmin(actorUserId, async (tx) => {
      const keys = await this.repository.organizationModuleKeys(tx, organizationId);
      if (keys === null) throw AppException.notFound('tenant_not_found', 'Workspace not found.');
      return { modules: keys };
    });
  }

  /**
   * A platform administrator's choice for a whole organisation. It is stored on the
   * organisation (new events pick it up) and applied to every existing event. Switching a
   * module off only flips the flag: its records and settings are kept.
   */
  async setForOrganization(
    organizationId: string,
    input: UpdateOrganizationModulesRequest,
    actorUserId: string,
  ): Promise<OrganizationModules> {
    const keys = assertOrganizationModules(input.modules);
    await this.organizationModules(organizationId, actorUserId);

    await this.tenantTransaction.withPlatformAdmin(actorUserId, (tx) =>
      this.repository.saveOrganizationModuleKeys(tx, organizationId, keys),
    );

    // The organisation id comes from an administrator's route and was just proven to exist.
    await this.tenantTransaction.withOrganizationScope(organizationId, async (tx) => {
      const events = await this.repository.organizationEventIds(tx, organizationId);
      for (const event of events) {
        for (const key of TOGGLEABLE_MODULE_KEYS) {
          await this.repository.upsert(tx, event.id, key, keys.includes(key), undefined);
        }
      }
    });

    await this.audit.record({
      action: AUDIT_ACTIONS.eventModulesUpdated,
      organizationId,
      actorUserId,
      targetType: 'organization',
      targetId: organizationId,
      metadata: { modules: keys },
    });

    return { modules: keys };
  }

  private async assertEvent(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
  ): Promise<void> {
    const event = await this.repository.eventExists(tx, organizationId, eventId);

    if (!event) {
      throw AppException.notFound('not_found', 'Event not found.');
    }
  }
}

/** The stored settings of a module when they are valid, its defaults otherwise. */
function effectiveSettings(moduleKey: string, stored: unknown): Record<string, unknown> {
  const definition = getModuleDefinition(moduleKey);
  const parsed = validateModuleSettings(moduleKey, stored ?? definition?.defaults ?? {});
  return parsed.success ? parsed.data : (definition?.defaults ?? {});
}
