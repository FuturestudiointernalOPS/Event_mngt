import { Injectable } from '@nestjs/common';
import type { PublicCatalogItem, PublicCatalogQuery } from '@event-platform/shared';
import type { PaginatedResult } from '../../common/types/authenticated-user';
import {
  buildCatalogWhere,
  PublicCatalogRepository,
  type PublicCatalogRow,
} from './public-catalog.repository';

export function toCatalogItem(row: PublicCatalogRow): PublicCatalogItem {
  return {
    slug: row.slug,
    name: row.name,
    organizationName: row.organization.name,
    format: row.format,
    timeZone: row.timeZone,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    venueName: row.venueName,
    bannerUrl: row.bannerUrl,
  };
}

@Injectable()
export class PublicCatalogService {
  constructor(private readonly catalog: PublicCatalogRepository) {}

  async list(query: PublicCatalogQuery): Promise<PaginatedResult<PublicCatalogItem>> {
    const [rows, total] = await this.catalog.list(
      buildCatalogWhere(query, new Date()),
      (query.page - 1) * query.pageSize,
      query.pageSize,
    );

    return { items: rows.map(toCatalogItem), page: query.page, pageSize: query.pageSize, total };
  }
}
