import { Injectable } from '@nestjs/common';
import type {
  CreateOutcomeRequest,
  Outcome,
  OutcomeList,
  UpdateOutcomeRequest,
} from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import {
  TenantTransactionService,
  type TenantPrismaClient,
} from '../../database/tenant-transaction.service';
import { toOutcome, toOutcomeList } from './outcomes.mapper';
import { OutcomesRepository, type OutcomeData } from './outcomes.repository';

/** Post-event outcomes: what the village achieved, followed up after the event. */
@Injectable()
export class OutcomesService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly repository: OutcomesRepository,
  ) {}

  list(eventId: string): Promise<OutcomeList> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      await this.assertEvent(tx, tenant.organizationId, eventId);
      const [rows, sums] = await Promise.all([
        this.repository.list(tx, tenant.organizationId, eventId),
        this.repository.summarise(tx, tenant.organizationId, eventId),
      ]);
      return toOutcomeList(rows, sums);
    });
  }

  create(eventId: string, input: CreateOutcomeRequest): Promise<Outcome> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      await this.assertEvent(tx, tenant.organizationId, eventId);
      await this.assertProfile(tx, tenant.organizationId, eventId, input.profileId);
      const row = await this.repository.create(
        tx,
        tenant.organizationId,
        eventId,
        tenant.userId || null,
        { ...this.toData(input), kind: input.kind, title: input.title },
      );
      return toOutcome(row);
    });
  }

  update(eventId: string, outcomeId: string, input: UpdateOutcomeRequest): Promise<Outcome> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      await this.assertProfile(tx, tenant.organizationId, eventId, input.profileId);
      const row = await this.repository.update(
        tx,
        tenant.organizationId,
        eventId,
        outcomeId,
        this.toData(input),
      );
      if (!row) throw AppException.notFound('not_found', 'Outcome not found.');
      return toOutcome(row);
    });
  }

  remove(eventId: string, outcomeId: string): Promise<void> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      const removed = await this.repository.remove(tx, tenant.organizationId, eventId, outcomeId);
      if (removed === 0) throw AppException.notFound('not_found', 'Outcome not found.');
    });
  }

  private toData(input: UpdateOutcomeRequest): OutcomeData {
    const data: OutcomeData = {};
    if (input.kind !== undefined) data.kind = input.kind;
    if (input.title !== undefined) data.title = input.title;
    if (input.profileId !== undefined) data.profileId = input.profileId ?? null;
    if (input.amountCents !== undefined) data.amountCents = input.amountCents ?? null;
    if (input.currency !== undefined) data.currency = input.currency ?? null;
    if (input.notes !== undefined) data.notes = input.notes ?? null;
    if (input.occurredOn !== undefined) {
      data.occurredOn = input.occurredOn ? new Date(`${input.occurredOn}T00:00:00.000Z`) : null;
    }
    return data;
  }

  private async assertEvent(tx: TenantPrismaClient, organizationId: string, eventId: string): Promise<void> {
    if (!(await this.repository.eventExists(tx, organizationId, eventId))) {
      throw AppException.notFound('not_found', 'Event not found.');
    }
  }

  /** A profile must belong to this event and tenant, never another one. */
  private async assertProfile(
    tx: TenantPrismaClient,
    organizationId: string,
    eventId: string,
    profileId: string | null | undefined,
  ): Promise<void> {
    if (!profileId) return;
    if (!(await this.repository.profileInEvent(tx, organizationId, eventId, profileId))) {
      throw AppException.unprocessable('invalid_reference', 'The profile does not belong to this event.');
    }
  }
}
