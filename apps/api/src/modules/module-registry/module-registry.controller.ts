import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  CAPABILITY_KEYS,
  type EventModule,
  type ModuleCatalogueEntry,
} from '@event-platform/shared';
import { RequireCapability } from '../../common/decorators/require-capability.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { ModuleRegistryService } from './module-registry.service';

/**
 * Catalogue and event activation.
 *
 * The catalogue needs only a signed-in user; the event routes resolve the workspace
 * from the verified membership, exactly like the rest of the tenant surface.
 */
@Controller()
export class ModuleRegistryController {
  constructor(private readonly modules: ModuleRegistryService) {}

  @Get('modules')
  catalogue(): ModuleCatalogueEntry[] {
    return this.modules.catalogue();
  }

  @TenantScoped('slug')
  @RequireCapability(CAPABILITY_KEYS.eventsViewModules)
  @Get('workspaces/:slug/events/:eventId/modules')
  list(@Param('eventId', new ParseUUIDPipe()) eventId: string): Promise<EventModule[]> {
    return this.modules.list(eventId);
  }
}
