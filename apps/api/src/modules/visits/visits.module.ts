import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { RegistrationsModule } from '../registrations/registrations.module';
import { PublicVisitsController, VisitsController } from './visits.controller';
import { VisitsRepository } from './visits.repository';
import { VisitsService } from './visits.service';

@Module({
  imports: [EventsModule, RegistrationsModule],
  controllers: [PublicVisitsController, VisitsController],
  providers: [VisitsService, VisitsRepository],
})
export class VisitsModule {}
