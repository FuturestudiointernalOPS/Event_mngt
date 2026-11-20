import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  CAPABILITY_KEYS,
  createOutcomeRequestSchema,
  updateOutcomeRequestSchema,
  type CreateOutcomeRequest,
  type Outcome,
  type OutcomeList,
  type UpdateOutcomeRequest,
} from '@event-platform/shared';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { OutcomesService } from './outcomes.service';

/** Post-event outcomes of one event. */
@Controller('workspaces/:slug/events/:eventId/outcomes')
@TenantScoped('slug')
export class OutcomesController {
  constructor(private readonly outcomes: OutcomesService) {}

  @Get()
  @RequireCapability(CAPABILITY_KEYS.outcomesView)
  list(@Param('eventId', new ParseUUIDPipe()) eventId: string): Promise<OutcomeList> {
    return this.outcomes.list(eventId);
  }

  @Post()
  @RequireCapability(CAPABILITY_KEYS.outcomesManage)
  create(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(createOutcomeRequestSchema)) body: CreateOutcomeRequest,
  ): Promise<Outcome> {
    return this.outcomes.create(eventId, body);
  }

  @Patch(':outcomeId')
  @RequireCapability(CAPABILITY_KEYS.outcomesManage)
  update(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('outcomeId', new ParseUUIDPipe()) outcomeId: string,
    @Body(new ZodValidationPipe(updateOutcomeRequestSchema)) body: UpdateOutcomeRequest,
  ): Promise<Outcome> {
    return this.outcomes.update(eventId, outcomeId, body);
  }

  @Delete(':outcomeId')
  @HttpCode(204)
  @RequireCapability(CAPABILITY_KEYS.outcomesManage)
  remove(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('outcomeId', new ParseUUIDPipe()) outcomeId: string,
  ): Promise<void> {
    return this.outcomes.remove(eventId, outcomeId);
  }
}
