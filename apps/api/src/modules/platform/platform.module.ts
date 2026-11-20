import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { PlatformDashboardController } from './platform-dashboard.controller';
import { PlatformDashboardRepository } from './platform-dashboard.repository';
import { PlatformDashboardService } from './platform-dashboard.service';
import { PlatformOrganizationsController } from './platform-organizations.controller';
import { PlatformOrganizationsRepository } from './platform-organizations.repository';
import { PlatformOrganizationsService } from './platform-organizations.service';

/** Cross-tenant organisation oversight and lifecycle (platform administrators only). */
@Module({
  imports: [OrganizationsModule],
  controllers: [PlatformOrganizationsController, PlatformDashboardController],
  providers: [
    PlatformOrganizationsService,
    PlatformOrganizationsRepository,
    PlatformDashboardService,
    PlatformDashboardRepository,
  ],
})
export class PlatformModule {}
