import type { OrganizationReport } from '@event-platform/shared';
import { describe, expect, it } from 'vitest';
import { registrationsTarget } from './dashboard-format';

const report = (...totals: number[]) =>
  ({ events: totals.map((total, index) => ({ id: `id${index}`, slug: `e${index}`, registrations: { total } })) }) as unknown as OrganizationReport;

describe('registrationsTarget', () => {
  it('opens the list of the only event that has registrations', () => {
    expect(registrationsTarget(report(0, 2), 'coton')).toBe('/organisation/coton/evenements/e1/inscrits');
  });

  it('opens the events when none or several have registrations', () => {
    expect(registrationsTarget(report(0, 0), 'coton')).toBe('/organisation/coton/evenements');
    expect(registrationsTarget(report(1, 2), 'coton')).toBe('/organisation/coton/evenements');
  });
});
