import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { WallController } from './wall.controller';
import { WallRepository } from './wall.repository';
import { WallService } from './wall.service';

@Module({
  imports: [EventsModule],
  controllers: [WallController],
  providers: [WallService, WallRepository],
})
export class WallModule {}
