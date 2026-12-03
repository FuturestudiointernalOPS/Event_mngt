import { Body, Controller, Get, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import {
  CAPABILITY_KEYS,
  updateOrganizationModulesRequestSchema,
  type OrganizationModules,
  type UpdateOrganizationModulesRequest,
} from '@event-platform/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { ModuleRegistryService } from '../module-registry/module-registry.service';

/** Which modules an organisation has: decided by platform administrators only. */
@Controller('platform/organizations/:organizationId/modules')
export class PlatformModulesController {
  constructor(private readonly modules: ModuleRegistryService) {}

  @RequireCapability(CAPABILITY_KEYS.platformOrganizationsManage)
  @Get()
  get(
    @Param('organizationId', new ParseUUIDPipe()) organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OrganizationModules> {
    return this.modules.organizationModules(organizationId, user.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformOrganizationsManage)
  @Put()
  set(
    @Param('organizationId', new ParseUUIDPipe()) organizationId: string,
    @Body(new ZodValidationPipe(updateOrganizationModulesRequestSchema)) body: UpdateOrganizationModulesRequest,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OrganizationModules> {
    return this.modules.setForOrganization(organizationId, body, user.id);
  }
}
