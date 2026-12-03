import { Module } from '@nestjs/common';
import { EditionsController } from './editions.controller';
import { EditionsRepository } from './editions.repository';
import { EditionsService } from './editions.service';
import { EventsController } from './events.controller';
import { DuplicateEventService } from './events.duplicate.service';
import { EventBannerService } from './events.banner.service';
import { EventsRepository } from './events.repository';
import { EventsService } from './events.service';
import { PublicCatalogController } from './public-catalog.controller';
import { PublicCatalogRepository } from './public-catalog.repository';
import { PublicCatalogService } from './public-catalog.service';
import { PublicEventsController } from './public-events.controller';

@Module({
  controllers: [EventsController, PublicCatalogController, PublicEventsController, EditionsController],
  providers: [
    EventsService,
    EventsRepository,
    DuplicateEventService,
    EventBannerService,
    EditionsService,
    EditionsRepository,
    PublicCatalogService,
    PublicCatalogRepository,
  ],
  exports: [EventsService],
})
export class EventsModule {}
