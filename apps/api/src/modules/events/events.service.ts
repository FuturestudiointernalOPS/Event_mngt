import { Injectable } from '@nestjs/common';
import {
  CreateEventRequest,
  EventDetail,
  EventSummary,
  EventTransitionAction,
  ListEventsQuery,
  UpdateEventRequest,
  uuidSchema,
} from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { AUDIT_ACTIONS } from '../../common/audit/audit.actions';
import { AuditService } from '../../common/audit/audit.service';
import type { PaginatedResult } from '../../common/types/authenticated-user';
import { ensureUniqueSlug, slugify, throwIfSlugConflict } from '../../common/utils/slug';
import { TenantTransactionService } from '../../database/tenant-transaction.service';
import { assertCanBeParent } from './editions.rules';
import { createWithFreeSlug } from './event-slug-write';
import { INITIAL_MODULE_KEYS } from './events.constants';
import { assertPublishable, nextStatusFor, shouldActivatePublishingModule } from './events.lifecycle';
import { toDetail, toSummary, type EventWithModules } from './events.mapper';
import { toEventUpdate } from './events.update';
import { toPublicContext, type PublicEventContext } from './events.projection';
import { buildListWhere, buildOrderBy } from './events.query';
import { EventsRepository, type PublicEventTarget } from './events.repository';

export type { PublicEventContext } from './events.projection';
export type { PublicEventTarget } from './events.repository';

/** Modules every new event starts with. Publishing adds its own module later. */

/**
 * Event container: lifecycle, visibility and editions.
 *
 * Rules and the transaction boundary live here; the query surface is in the repository.
 * All tenant-owned access runs through TenantTransactionService with explicit
 * organizationId predicates; row-level security is the second layer.
 */
@Injectable()
export class EventsService {
  constructor(
    private readonly tenantTransaction: TenantTransactionService,
    private readonly events: EventsRepository,
    private readonly audit: AuditService,
  ) {}

  async list(query: ListEventsQuery): Promise<PaginatedResult<EventSummary>> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      const [rows, total] = await this.events.list(
        tx,
        buildListWhere(query, tenant.organizationId, tenant.eventIds),
        buildOrderBy(query.sort),
        (query.page - 1) * query.pageSize,
        query.pageSize,
      );

      return {
        items: rows.map(toSummary),
        page: query.page,
        pageSize: query.pageSize,
        total,
      };
    });
  }

  async create(input: CreateEventRequest, userId: string): Promise<EventDetail> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      const slug = input.slug
        ? slugify(input.slug)
        : await ensureUniqueSlug(input.name, async (candidate) => {
            const found = await this.events.findSlugConflict(
              tx,
              tenant.organizationId,
              candidate,
            );
            return found !== null;
          });

      const clash = await this.events.findSlugConflict(tx, tenant.organizationId, slug);

      if (clash) {
        throw AppException.conflict(
          'slug_taken',
          'An event with this web address already exists in this workspace.',
        );
      }

      if (input.parentEventId) {
        const parent = await this.events.findParentForCreate(
          tx,
          tenant.organizationId,
          input.parentEventId,
        );
        if (!parent) {
          throw AppException.badRequest(
            'invalid_reference',
            'The parent event does not exist in this workspace.',
          );
        }

        // Depth is one, whichever route creates the edition.
        assertCanBeParent(parent);
      }

      const insert = (eventSlug: string): Promise<EventWithModules> =>
        this.events.create(tx, {
          organizationId: tenant.organizationId,
          createdByUserId: userId,
          parentEventId: input.parentEventId ?? null,
          slug: eventSlug,
          name: input.name,
          description: input.description ?? null,
          format: input.format,
          visibility: input.visibility,
          timeZone: input.timeZone,
          startsAt: new Date(input.startsAt),
          endsAt: new Date(input.endsAt),
          venueName: input.venueName ?? null,
          venueAddress: input.venueAddress ?? null,
          meetingUrl: input.meetingUrl || null,
          initialModuleKeys: INITIAL_MODULE_KEYS,
        });

      // A slug the user typed is theirs: refuse rather than silently rename it. A slug we
      // generated may still clash outside this workspace, which the pre-check cannot see.
      if (input.slug) {
        try {
          return toDetail(await insert(slug));
        } catch (error) {
          throwIfSlugConflict(error);
        }
      }

      return toDetail(await createWithFreeSlug(insert, slug, tx));
    });
  }

  /** One event of the workspace, designated by its id or by its slug. */
  async getByRef(ref: string): Promise<EventDetail> {
    return this.tenantTransaction.withTenant(async (tx, tenant) => {
      const event = uuidSchema.safeParse(ref).success
        ? await this.events.findById(tx, tenant.organizationId, ref)
        : await this.events.findBySlug(tx, tenant.organizationId, ref);

      if (!event) {
        throw AppException.notFound('not_found', 'Event not found.');
      }

      return toDetail(event);
    });
  }

  async publish(eventId: string): Promise<EventDetail> {
    const detail = await this.tenantTransaction.withTenant(async (tx, tenant) => {
      const event = await this.events.findStatus(tx, tenant.organizationId, eventId);

      if (!event) {
        throw AppException.notFound('not_found', 'Event not found.');
      }

      assertPublishable(event.status);

      if (shouldActivatePublishingModule(event.visibility)) {
        await this.events.enablePublishingModule(tx, event.id);
      }

      return toDetail(await this.events.publish(tx, event.id));
    });

    await this.audit.record({
      action: AUDIT_ACTIONS.eventPublished,
      targetType: 'event',
      targetId: eventId,
    });

    return detail;
  }

  /** Edits the container. The status is owned by the transition route, never by a PATCH. */
  async update(eventId: string, input: UpdateEventRequest): Promise<EventDetail> {
    const detail = await this.tenantTransaction.withTenant(async (tx, tenant) => {
      const event = await this.events.findStatus(tx, tenant.organizationId, eventId);

      if (!event) {
        throw AppException.notFound('not_found', 'Event not found.');
      }

      try {
        return toDetail(await this.events.update(tx, event.id, toEventUpdate(input)));
      } catch (error) {
        throwIfSlugConflict(error);
      }
    });

    await this.audit.record({
      action: AUDIT_ACTIONS.eventUpdated,
      targetType: 'event',
      targetId: eventId,
    });

    return detail;
  }

  /** Any lifecycle move that is not a publish. The rule table decides what is legal. */
  async transition(
    eventId: string,
    action: EventTransitionAction,
  ): Promise<EventDetail> {
    const detail = await this.tenantTransaction.withTenant(async (tx, tenant) => {
      const event = await this.events.findStatus(tx, tenant.organizationId, eventId);

      if (!event) {
        throw AppException.notFound('not_found', 'Event not found.');
      }

      const next = nextStatusFor(action, event.status);
      return toDetail(await this.events.setStatus(tx, event.id, next));
    });

    await this.audit.record({
      action: AUDIT_ACTIONS.eventTransitioned,
      targetType: 'event',
      targetId: eventId,
      metadata: { transition: action },
    });

    return detail;
  }

  /**
   * Public registration target, resolved from the event slug before any tenant context
   * exists. The caller uses the organisation id from the row, never from the request.
   */
  findPublicTarget(eventSlug: string): Promise<PublicEventTarget | null> {
    return this.events.findPublicTarget(eventSlug);
  }

  /**
   * Public event context. Runs without a session: the event is located through the
   * public read policy, then the projection is read inside the organisation scope so
   * branding and settings stay protected. Visibility is enforced in both queries.
   */
  async getPublicContext(eventSlug: string): Promise<PublicEventContext> {
    const located = await this.events.findPublicEventLocation(eventSlug);

    if (!located) {
      throw AppException.notFound('not_found', 'Event not found.');
    }

    const row = await this.tenantTransaction.withOrganizationScope(
      located.organizationId,
      (tx) => this.events.findPublicContextById(tx, located.id, located.organizationId),
    );

    if (!row) {
      throw AppException.notFound('not_found', 'Event not found.');
    }

    return toPublicContext(row);
  }
}
