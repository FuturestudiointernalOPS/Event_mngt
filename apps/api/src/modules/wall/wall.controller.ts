import { Controller, Get, Param } from '@nestjs/common';
import type { EventWall } from '@event-platform/shared';
import { Public } from '../../common/decorators/public.decorator';
import { RATE_LIMIT_BUDGETS } from '../../common/rate-limit/rate-limit.budgets';
import { RateLimit } from '../../common/rate-limit/rate-limit.decorator';
import { WallService } from './wall.service';

/** The anonymised live counts of a public event, for a screen at the venue. */
@Controller('public/events')
export class WallController {
  constructor(private readonly wall: WallService) {}

  @Public()
  @RateLimit(...RATE_LIMIT_BUDGETS.public.wall)
  @Get(':eventSlug/wall')
  forEvent(@Param('eventSlug') eventSlug: string): Promise<EventWall> {
    return this.wall.forEvent(eventSlug);
  }
}
