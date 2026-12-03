import { Body, Controller, Delete, Get, HttpCode, Param, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  submitRegistrationRequestSchema,
  type RecognizedRegistration,
  type RegistrationReceipt,
  type SubmitRegistrationRequest,
} from '@event-platform/shared';
import { Public } from '../../common/decorators/public.decorator';
import { Idempotent } from '../../common/idempotency/idempotency.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RATE_LIMIT_BUDGETS } from '../../common/rate-limit/rate-limit.budgets';
import { RateLimit } from '../../common/rate-limit/rate-limit.decorator';
import { RegistrantSessionService } from './registrant-session.service';
import { RegistrationSubmissionService } from './registration-submission.service';

/**
 * The only unauthenticated write in the product.
 *
 * The event slug resolves the organisation server-side, the route is rate-limited by
 * IP, and an `Idempotency-Key` header makes a retry return the first receipt. The browser
 * that registered keeps token cookies, which let it read its own confirmation again.
 */
@Controller('public/events')
export class PublicRegistrationsController {
  constructor(
    private readonly submissions: RegistrationSubmissionService,
    private readonly registrants: RegistrantSessionService,
  ) {}

  @Public()
  @RateLimit(...RATE_LIMIT_BUDGETS.public.registration)
  @Idempotent()
  @Post(':eventSlug/registrations')
  async submit(
    @Param('eventSlug') eventSlug: string,
    @Body(new ZodValidationPipe(submitRegistrationRequestSchema))
    body: SubmitRegistrationRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<RegistrationReceipt> {
    const receipt = await this.submissions.submit(eventSlug, body, request.ip ?? null);
    await this.registrants.remember(response, eventSlug, body, receipt);
    return receipt;
  }

  @Public()
  @RateLimit(...RATE_LIMIT_BUDGETS.public.recognition)
  @Get(':eventSlug/my-registration')
  mine(
    @Param('eventSlug') eventSlug: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<RecognizedRegistration> {
    return this.registrants.recognize(request, response, eventSlug);
  }

  /** "This is not me": a shared computer must be able to forget. */
  @Public()
  @RateLimit(...RATE_LIMIT_BUDGETS.public.recognition)
  @HttpCode(204)
  @Delete(':eventSlug/my-registration')
  forget(@Param('eventSlug') eventSlug: string, @Res({ passthrough: true }) response: Response): void {
    this.registrants.forget(response, eventSlug);
  }
}
