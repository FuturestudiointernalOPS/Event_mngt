import { describe, expect, it, vi } from 'vitest';
import { buildCatalogWhere, type PublicCatalogRepository } from './public-catalog.repository';
import { PublicCatalogService, toCatalogItem } from './public-catalog.service';

const NOW = new Date('2026-11-26T12:00:00Z');

const row = {
  slug: 'village',
  name: 'Innovation Village',
  format: 'IN_PERSON' as const,
  timeZone: 'Africa/Abidjan',
  startsAt: new Date('2027-03-12T09:00:00Z'),
  endsAt: new Date('2027-03-14T18:00:00Z'),
  venueName: 'Abidjan',
  bannerUrl: null,
  organization: { name: 'Future Studio' },
};

describe('public catalogue', () => {
  it('lists only public, upcoming events of active organisations', () => {
    const where = buildCatalogWhere({ page: 1, pageSize: 20 }, NOW);

    expect(where.visibility).toBe('PUBLIC');
    expect(where.endsAt).toEqual({ gte: NOW });
    expect(where.organization).toEqual({ status: 'ACTIVE' });
    expect(where.status).toEqual({ notIn: ['DRAFT', 'CANCELLED', 'ARCHIVED', 'COMPLETED'] });
  });

  it('adds the search and format filters without loosening visibility', () => {
    const where = buildCatalogWhere({ page: 1, pageSize: 20, search: 'abi', format: 'HYBRID' }, NOW);

    expect(where.visibility).toBe('PUBLIC');
    expect(where.format).toBe('HYBRID');
    expect(where.OR).toHaveLength(2);
  });

  it('projects a row without internal identifiers', () => {
    expect(toCatalogItem(row)).toEqual({
      slug: 'village',
      name: 'Innovation Village',
      organizationName: 'Future Studio',
      format: 'IN_PERSON',
      timeZone: 'Africa/Abidjan',
      startsAt: '2027-03-12T09:00:00.000Z',
      endsAt: '2027-03-14T18:00:00.000Z',
      venueName: 'Abidjan',
      bannerUrl: null,
    });
  });

  it('turns the page number into an offset', async () => {
    const list = vi.fn().mockResolvedValue([[row], 41]);
    const service = new PublicCatalogService({ list } as unknown as PublicCatalogRepository);

    const result = await service.list({ page: 3, pageSize: 20 });

    expect(list).toHaveBeenCalledWith(expect.anything(), 40, 20);
    expect(result).toMatchObject({ page: 3, pageSize: 20, total: 41 });
  });
});
