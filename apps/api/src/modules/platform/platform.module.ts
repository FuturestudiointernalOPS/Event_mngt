import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ModuleRegistryModule } from '../module-registry/module-registry.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { PlatformDashboardController } from './platform-dashboard.controller';
import { PlatformDashboardRepository } from './platform-dashboard.repository';
import { PlatformDashboardService } from './platform-dashboard.service';
import { PlatformModulesController } from './platform-modules.controller';
import { PlatformUsersController } from './platform-users.controller';
import { PlatformUsersRepository } from './platform-users.repository';
import { PlatformUsersService } from './platform-users.service';
import { PlatformOrganizationsController } from './platform-organizations.controller';
import { PlatformOrganizationsRepository } from './platform-organizations.repository';
import { PlatformOrganizationsService } from './platform-organizations.service';

/** Cross-tenant organisation oversight and lifecycle (platform administrators only). */
@Module({
  imports: [OrganizationsModule, AuthModule, ModuleRegistryModule],
  controllers: [PlatformOrganizationsController, PlatformDashboardController, PlatformUsersController, PlatformModulesController],
  providers: [
    PlatformOrganizationsService,
    PlatformOrganizationsRepository,
    PlatformDashboardService,
    PlatformDashboardRepository,
    PlatformUsersService,
    PlatformUsersRepository,
  ],
})
export class PlatformModule {}
