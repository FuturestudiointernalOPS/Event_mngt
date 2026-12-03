import { Body, Controller, Get, Put } from '@nestjs/common';
import { updateAccountProfileSchema, type AccountProfile, type AccountProfileChanges } from '@event-platform/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { AccountProfileService } from './account-profile.service';

/** Self-service description of the signed-in user. */
@Controller('auth/profile')
export class AccountProfileController {
  constructor(private readonly profiles: AccountProfileService) {}

  @Get()
  read(@CurrentUser() user: AuthenticatedUser): Promise<AccountProfile> {
    return this.profiles.read(user.id);
  }

  @Put()
  save(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateAccountProfileSchema)) body: AccountProfileChanges,
  ): Promise<AccountProfile> {
    return this.profiles.save(user.id, body);
  }
}
