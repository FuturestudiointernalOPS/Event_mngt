import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  CAPABILITY_KEYS,
  decideRegistrationRequestSchema,
  listRegistrationsQuerySchema,
  importRegistrationsRequestSchema,
  type ImportOutcome,
  type ImportRegistrationsRequest,
  type DecideRegistrationRequest,
  type ListRegistrationsQuery,
  type RegistrationDetail,
  type RegistrationSummary,
} from '@event-platform/shared';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { PaginatedResult } from '../../common/types/authenticated-user';
import { RegistrationImportService } from './registration-import.service';
import { RegistrationsService } from './registrations.service';

/** Staff registration list, detail and the approval decisions. */
@Controller('workspaces/:slug/events/:eventId/registrations')
@TenantScoped('slug')
export class RegistrationsController {
  constructor(
    private readonly registrations: RegistrationsService,
    private readonly imports: RegistrationImportService,
  ) {}

  @Post('import')
  @RequireCapability(CAPABILITY_KEYS.registrationsImport)
  @HttpCode(HttpStatus.OK)
  import(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(importRegistrationsRequestSchema))
    body: ImportRegistrationsRequest,
  ): Promise<ImportOutcome[]> {
    return this.imports.import(eventId, body);
  }

  @Get()
  @RequireCapability(CAPABILITY_KEYS.registrationsView)
  list(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Query(new ZodValidationPipe(listRegistrationsQuerySchema))
    query: ListRegistrationsQuery,
  ): Promise<PaginatedResult<RegistrationSummary>> {
    return this.registrations.list(eventId, query);
  }

  @Get(':registrationId')
  @RequireCapability(CAPABILITY_KEYS.registrationsView)
  detail(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('registrationId', new ParseUUIDPipe()) registrationId: string,
  ): Promise<RegistrationDetail> {
    return this.registrations.detail(eventId, registrationId);
  }

  @Post(':registrationId/approve')
  @RequireCapability(CAPABILITY_KEYS.registrationsApprove)
  approve(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('registrationId', new ParseUUIDPipe()) registrationId: string,
    @Body(new ZodValidationPipe(decideRegistrationRequestSchema))
    body: DecideRegistrationRequest,
  ): Promise<RegistrationDetail> {
    return this.registrations.approve(eventId, registrationId, body);
  }

  @Post(':registrationId/reject')
  @RequireCapability(CAPABILITY_KEYS.registrationsReject)
  reject(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('registrationId', new ParseUUIDPipe()) registrationId: string,
    @Body(new ZodValidationPipe(decideRegistrationRequestSchema))
    body: DecideRegistrationRequest,
  ): Promise<RegistrationDetail> {
    return this.registrations.reject(eventId, registrationId, body);
  }

  @Post(':registrationId/erase')
  @RequireCapability(CAPABILITY_KEYS.registrationsErase)
  @HttpCode(HttpStatus.NO_CONTENT)
  erase(
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('registrationId', new ParseUUIDPipe()) registrationId: string,
  ): Promise<void> {
    return this.registrations.erase(eventId, registrationId);
  }
}
