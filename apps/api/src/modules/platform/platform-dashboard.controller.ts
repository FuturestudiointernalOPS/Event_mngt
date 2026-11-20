import { Controller, Get, Query } from '@nestjs/common';
import {
  CAPABILITY_KEYS,
  platformAuditQuerySchema,
  type PlatformAccess,
  type PlatformAuditEntry,
  type PlatformAuditQuery,
  type PlatformDashboard,
} from '@event-platform/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, PaginatedResult } from '../../common/types/authenticated-user';
import { PlatformDashboardService } from './platform-dashboard.service';

/** Read-only views across every organisation, for platform administrators. */
@Controller('platform')
export class PlatformDashboardController {
  constructor(private readonly dashboards: PlatformDashboardService) {}

  @RequireCapability(CAPABILITY_KEYS.platformOrganizationsManage)
  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthenticatedUser): Promise<PlatformDashboard> {
    return this.dashboards.dashboard(user.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformOrganizationsManage)
  @Get('audit')
  audit(
    @Query(new ZodValidationPipe(platformAuditQuerySchema)) query: PlatformAuditQuery,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResult<PlatformAuditEntry>> {
    return this.dashboards.audit(query, user.id);
  }

  @RequireCapability(CAPABILITY_KEYS.platformOrganizationsManage)
  @Get('access')
  access(@CurrentUser() user: AuthenticatedUser): Promise<PlatformAccess> {
    return this.dashboards.access(user.id);
  }
}
