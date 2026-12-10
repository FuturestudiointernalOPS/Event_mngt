import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CAPABILITY_KEYS, addEventStaffRequestSchema, type AddEventStaffRequest, type EventStaffEntry } from '@event-platform/shared';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { Idempotent } from '../../common/idempotency/idempotency.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RATE_LIMIT_BUDGETS } from '../../common/rate-limit/rate-limit.budgets';
import { RateLimit } from '../../common/rate-limit/rate-limit.decorator';
import { EventStaffService } from './event-staff.service';

/** Who scans at the door of one event. */
@Controller('workspaces/:slug/events/:eventId/staff')
@TenantScoped('slug')
export class EventStaffController {
  constructor(private readonly staff: EventStaffService) {}

  @Get()
  @RequireCapability(CAPABILITY_KEYS.organizationViewMembers)
  list(@Param('eventId', new ParseUUIDPipe()) eventId: string): Promise<EventStaffEntry[]> {
    return this.staff.list(eventId);
  }

  @Post()
  @RequireCapability(CAPABILITY_KEYS.organizationInviteMembers)
  @RateLimit(...RATE_LIMIT_BUDGETS.workspace.invite)
  @Idempotent()
  add(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(addEventStaffRequestSchema)) body: AddEventStaffRequest,
  ): Promise<EventStaffEntry> {
    return this.staff.add(eventId, body);
  }

  @Delete(':staffId')
  @RequireCapability(CAPABILITY_KEYS.organizationRemoveMembers)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('staffId', new ParseUUIDPipe()) staffId: string,
  ): Promise<void> {
    return this.staff.remove(eventId, staffId);
  }
}
