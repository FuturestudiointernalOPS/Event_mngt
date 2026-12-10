import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import {
  CAPABILITY_KEYS,
  recordVisitRequestSchema,
  type EventVisitors,
  type RecordVisitRequest,
} from '@event-platform/shared';
import { Public } from '../../common/decorators/public.decorator';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RATE_LIMIT_BUDGETS } from '../../common/rate-limit/rate-limit.budgets';
import { RateLimit } from '../../common/rate-limit/rate-limit.decorator';
import { VisitsService } from './visits.service';

/** Under the event's public path, so the registrant cookie of that event comes along. */
@Controller('public/events')
export class PublicVisitsController {
  constructor(private readonly visits: VisitsService) {}

  @Public()
  @RateLimit(...RATE_LIMIT_BUDGETS.public.recognition)
  @HttpCode(204)
  @Post(':eventSlug/visits')
  record(
    @Param('eventSlug') eventSlug: string,
    @Body(new ZodValidationPipe(recordVisitRequestSchema)) body: RecordVisitRequest,
    @Req() request: Request,
  ): Promise<void> {
    return this.visits.record(eventSlug, body, request);
  }
}

@Controller('workspaces/:slug/events/:eventId/visits')
@TenantScoped('slug')
export class VisitsController {
  constructor(private readonly visits: VisitsService) {}

  /** Names of registrants appear, so this needs the same right as the list of registrants. */
  @Get()
  @RequireCapability(CAPABILITY_KEYS.registrationsView)
  list(@Param('eventId', new ParseUUIDPipe()) eventId: string): Promise<EventVisitors> {
    return this.visits.list(eventId);
  }
}
