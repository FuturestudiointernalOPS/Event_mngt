import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CAPABILITY_KEYS, badgeLookupRequestSchema, type BadgeLookup, type BadgeLookupRequest } from '@event-platform/shared';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { BadgeVerificationService } from './badge-verification.service';

/** POST so the badge code never lands in a URL or an access log. */
@Controller('workspaces/:slug/badges')
@TenantScoped('slug')
export class BadgeLookupController {
  constructor(private readonly verification: BadgeVerificationService) {}

  @Post('lookup')
  @HttpCode(HttpStatus.OK)
  @RequireCapability(CAPABILITY_KEYS.checkInOperate)
  lookup(@Body(new ZodValidationPipe(badgeLookupRequestSchema)) body: BadgeLookupRequest): Promise<BadgeLookup> {
    return this.verification.describe(body.badgeCode);
  }
}
