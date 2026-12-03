import { Injectable } from '@nestjs/common';
import type { ImportOutcome, ImportRegistrationRow, ImportRegistrationsRequest, RegistrationField } from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { AUDIT_ACTIONS } from '../../common/audit/audit.actions';
import { AuditService } from '../../common/audit/audit.service';
import { RegistrationSource, RegistrationStatus } from '../../database/prisma-client';
import { TenantTransactionService, type TenantPrismaClient } from '../../database/tenant-transaction.service';
import { BadgesService, type IssuedBadgeNotice } from '../badges/badges.service';
import { ModuleRegistryService } from '../module-registry/module-registry.service';
import { RegistrationFormService } from '../registration-forms/registration-form.service';
import { answeredFields, validateAnswers } from './registration-answers';
import { allocateReference } from './registration-reference';
import { RegistrationsRepository } from './registrations.repository';

interface Imported {
  outcome: ImportOutcome;
  notice: IssuedBadgeNotice | null;
}

/**
 * Registrations added by staff from a file. The organiser vouches for the list, so each
 * row is approved at once, without the public window; no consent is recorded for them.
 * Every row has its own transaction: one bad line does not lose the others.
 */
@Injectable()
export class RegistrationImportService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly repository: RegistrationsRepository,
    private readonly forms: RegistrationFormService,
    private readonly modules: ModuleRegistryService,
    private readonly badges: BadgesService,
    private readonly audit: AuditService,
  ) {}

  async import(eventId: string, input: ImportRegistrationsRequest): Promise<ImportOutcome[]> {
    // A missing answer does not reject an imported person; a wrong one does.
    const fields = await this.tenantTransaction.withTenant(async (tx, tenant) => {
      if (!(await this.repository.eventExists(tx, tenant.organizationId, eventId))) {
        throw AppException.notFound('not_found', 'Event not found.');
      }
      await this.modules.requireEnabled(tx, tenant.organizationId, eventId, 'registration');
      const form = await this.forms.formSnapshot(tx, tenant.organizationId, eventId);
      return (form ?? []).map((field) => ({ ...field, required: false }));
    });

    const outcomes: ImportOutcome[] = [];
    for (const row of input.rows) {
      const { outcome, notice } = await this.importOne(eventId, row, fields);
      outcomes.push(outcome);
      if (notice && input.sendBadges) await this.badges.notifyIssued(notice);
    }

    const created = outcomes.filter((outcome) => outcome.status === 'CREATED').length;
    await this.audit.record({
      action: AUDIT_ACTIONS.registrationsImported,
      targetType: 'event',
      targetId: eventId,
      metadata: { received: input.rows.length, created, badgesSent: input.sendBadges },
    });
    return outcomes;
  }

  private importOne(eventId: string, row: ImportRegistrationRow, fields: RegistrationField[]): Promise<Imported> {
    const email = row.email.trim().toLowerCase();
    const without = (status: 'DUPLICATE' | 'REJECTED', message: string | null): Imported => ({ outcome: { email, status, message }, notice: null });

    const issues = validateAnswers(fields, row.answers);
    if (issues.length > 0) {
      return Promise.resolve(without('REJECTED', issues.map((issue) => `${issue.path}: ${issue.message}`).join('; ')));
    }

    return this.tenantTransaction.withTenant(async (tx: TenantPrismaClient, tenant) => {
      const { organizationId } = tenant;
      const person =
        (await this.repository.findPersonByEmail(tx, organizationId, email)) ??
        (await this.repository.createPerson(tx, {
          organizationId, email, firstName: row.firstName, lastName: row.lastName,
          phone: row.phone ?? null, organizationName: null, jobTitle: null, country: null,
        }));
      if (await this.repository.findDuplicate(tx, organizationId, eventId, person.id)) return without('DUPLICATE', null);

      const registration = await this.repository.create(tx, {
        organizationId,
        eventId,
        personId: person.id,
        categoryId: null,
        reference: await allocateReference(async (candidate) => (await this.repository.findReference(tx, eventId, candidate)) !== null),
        status: RegistrationStatus.APPROVED,
        source: RegistrationSource.IMPORT,
        answers: answeredFields(fields, row.answers),
      });
      const notice = await this.badges.issueForApproved(tx, organizationId, eventId, registration.id);
      return { outcome: { email, status: 'CREATED' as const, message: null }, notice };
    });
  }
}
