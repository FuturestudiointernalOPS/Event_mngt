import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { activateStaffRequestSchema } from '@event-platform/shared';
import type { ActivateStaffRequest, ActivateStaffResponse, InvitationPreview } from '@event-platform/shared';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RATE_LIMIT_BUDGETS } from '../../common/rate-limit/rate-limit.budgets';
import { RateLimit } from '../../common/rate-limit/rate-limit.decorator';
import { StaffActivationService } from './staff-activation.service';

/** Public on purpose: the secret invitation token is the credential. */
@Controller('auth/invitations')
export class StaffActivationController {
  constructor(private readonly activation: StaffActivationService) {}

  @Public()
  @RateLimit(...RATE_LIMIT_BUDGETS.auth.invitationPreview)
  @Get(':token')
  preview(@Param('token') token: string): Promise<InvitationPreview> {
    return this.activation.preview(token);
  }

  @Public()
  @RateLimit(...RATE_LIMIT_BUDGETS.auth.invitationActivate)
  @Post(':token/activate')
  @HttpCode(HttpStatus.OK)
  activate(
    @Param('token') token: string,
    @Body(new ZodValidationPipe(activateStaffRequestSchema)) body: ActivateStaffRequest,
  ): Promise<ActivateStaffResponse> {
    return this.activation.activate(token, body.password);
  }
}
