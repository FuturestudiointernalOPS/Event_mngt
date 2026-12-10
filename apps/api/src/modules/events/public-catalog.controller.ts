import { Controller, Get, Query } from '@nestjs/common';
import {
  publicCatalogQuerySchema,
  type PublicCatalogItem,
  type PublicCatalogQuery,
} from '@event-platform/shared';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { PaginatedResult } from '../../common/types/authenticated-user';
import { PublicCatalogService } from './public-catalog.service';

/** Anonymous list of upcoming public events, across every active organisation. */
@Controller('public/events')
export class PublicCatalogController {
  constructor(private readonly catalog: PublicCatalogService) {}

  @Public()
  @Get()
  list(
    @Query(new ZodValidationPipe(publicCatalogQuerySchema)) query: PublicCatalogQuery,
  ): Promise<PaginatedResult<PublicCatalogItem>> {
    return this.catalog.list(query);
  }
}
