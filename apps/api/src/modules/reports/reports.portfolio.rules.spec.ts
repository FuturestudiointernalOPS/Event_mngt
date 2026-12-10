import { describe, expect, it } from 'vitest';
import {
  capacityByEvent,
  portfolioEventExtras,
  toRecentRegistrations,
  totalCapacity,
} from './reports.portfolio.rules';

describe('capacityByEvent', () => {
  it('sums the active categories of an event', () => {
    const result = capacityByEvent([
      { eventId: 'e1', capacity: 100 },
      { eventId: 'e1', capacity: 50 },
    ]);
    expect(result.get('e1')).toBe(150);
  });

  it('is unlimited (null) as soon as one category has no ceiling', () => {
    const result = capacityByEvent([
      { eventId: 'e1', capacity: 100 },
      { eventId: 'e1', capacity: null },
      { eventId: 'e1', capacity: 20 },
    ]);
    expect(result.get('e1')).toBeNull();
  });

  it('keeps events apart', () => {
    const result = capacityByEvent([
      { eventId: 'e1', capacity: 10 },
      { eventId: 'e2', capacity: null },
    ]);
    expect(result.get('e1')).toBe(10);
    expect(result.get('e2')).toBeNull();
  });
});

describe('totalCapacity', () => {
  const event = (capacity: number | null) => ({ capacity }) as never;

  it('ignores unlimited events', () => {
    expect(totalCapacity([event(100), event(null), event(50)])).toBe(150);
  });

  it('is null when no event has a finite capacity', () => {
    expect(totalCapacity([event(null)])).toBeNull();
    expect(totalCapacity([])).toBeNull();
  });
});

describe('toRecentRegistrations', () => {
  it('flattens the person, category and event names', () => {
    const rows = toRecentRegistrations([
      {
        id: 'r1',
        eventId: 'e1',
        status: 'APPROVED',
        createdAt: new Date('2026-11-20T10:00:00Z'),
        event: { name: 'Summit' },
        category: null,
        person: { firstName: 'Claire', lastName: 'Lefèvre', organizationName: 'BNP' },
      },
    ]);
    expect(rows[0]).toMatchObject({
      displayName: 'Claire Lefèvre',
      organizationName: 'BNP',
      categoryName: null,
      eventName: 'Summit',
      createdAt: '2026-11-20T10:00:00.000Z',
    });
  });
});

describe('portfolioEventExtras', () => {
  const event = { endsAt: new Date('2026-11-21T10:00:00Z'), venueName: null, bannerUrl: null } as never;

  it('says whether the event has a scanner at all', () => {
    const on = { ...(event as object), modules: [{ moduleKey: 'checkin' }] } as never;
    const off = { ...(event as object), modules: [] } as never;
    expect(portfolioEventExtras(on, new Map()).checkInEnabled).toBe(true);
    expect(portfolioEventExtras(off, new Map()).checkInEnabled).toBe(false);
  });
});
