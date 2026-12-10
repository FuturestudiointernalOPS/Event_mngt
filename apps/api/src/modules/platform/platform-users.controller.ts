import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  CAPABILITY_KEYS,
  deletePlatformUserRequestSchema,
  listPlatformUsersQuerySchema,
  setPlatformAdminRequestSchema,
  updatePlatformUserStatusRequestSchema,
  type DeletePlatformUserRequest,
  type ListPlatformUsersQuery,
  type PlatformUserDetail,
  type PlatformUserSummary,
  type SetPlatformAdminRequest,
  type UpdatePlatformUserStatusRequest,
} from '@event-platform/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, PaginatedResult } from '../../common/types/authenticated-user';
import { PlatformUsersService } from './platform-users.service';

/** Account administration across every organisation (platform administrators only). */
@Controller('platform/users')
export class PlatformUsersController {
  constructor(private readonly users: PlatformUsersService) {}

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Get()
  list(
    @Query(new ZodValidationPipe(listPlatformUsersQuerySchema)) query: ListPlatformUsersQuery,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResult<PlatformUserSummary>> {
    return this.users.list(query, user.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Get(':userId')
  detail(@Param('userId', new ParseUUIDPipe()) userId: string, @CurrentUser() actor: AuthenticatedUser): Promise<PlatformUserDetail> {
    return this.users.detail(userId, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Patch(':userId/status')
  setStatus(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body(new ZodValidationPipe(updatePlatformUserStatusRequestSchema)) body: UpdatePlatformUserStatusRequest,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PlatformUserDetail> {
    return this.users.setStatus(userId, body, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Patch(':userId/admin')
  setAdmin(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body(new ZodValidationPipe(setPlatformAdminRequestSchema)) body: SetPlatformAdminRequest,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PlatformUserDetail> {
    return this.users.setAdmin(userId, body, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Post(':userId/verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Param('userId', new ParseUUIDPipe()) userId: string, @CurrentUser() actor: AuthenticatedUser): Promise<PlatformUserDetail> {
    return this.users.verifyEmail(userId, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Post(':userId/password-reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  sendPasswordReset(@Param('userId', new ParseUUIDPipe()) userId: string, @CurrentUser() actor: AuthenticatedUser): Promise<void> {
    return this.users.sendPasswordReset(userId, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Post(':userId/revoke-sessions')
  @HttpCode(HttpStatus.OK)
  revokeSessions(@Param('userId', new ParseUUIDPipe()) userId: string, @CurrentUser() actor: AuthenticatedUser): Promise<PlatformUserDetail> {
    return this.users.revokeSessions(userId, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Post(':userId/reset-mfa')
  @HttpCode(HttpStatus.OK)
  resetMfa(@Param('userId', new ParseUUIDPipe()) userId: string, @CurrentUser() actor: AuthenticatedUser): Promise<PlatformUserDetail> {
    return this.users.resetMfa(userId, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Delete(':userId/memberships/:organizationId')
  removeMembership(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Param('organizationId', new ParseUUIDPipe()) organizationId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PlatformUserDetail> {
    return this.users.removeMembership(userId, organizationId, actor.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformUsersManage)
  @Post(':userId/delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body(new ZodValidationPipe(deletePlatformUserRequestSchema)) body: DeletePlatformUserRequest,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    return this.users.remove(userId, body, actor.id);
  }
}
