import { matchRoutes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { meetingsTarget, registrationsTarget } from '@/features/workspace/components/dashboard-format';
import { modernAddress } from '@/lib/legacy-paths';
import { paths } from '@/lib/paths';
import { router } from './router';

/** True when the address is a screen of its own, neither "not found" nor a catch-all redirect. */
function isScreen(address: string): boolean {
  const matches = matchRoutes(router.routes, address.split(/[?#]/)[0] ?? address);
  return Boolean(matches) && matches?.at(-1)?.route.path !== '*';
}

const fixed = Object.values(paths).filter((value): value is string => typeof value === 'string');
const built = [
  paths.publicEvent('e'), paths.publicRegistration('e'), paths.publicShowcase('e'),
  paths.workspace('o'), paths.events('o'), paths.newEvent('o'), paths.event('o', 'e'),
  paths.eventRegistrations('o', 'e'), paths.eventDoor('o', 'e'), paths.scanner('o', 'e'),
  paths.help('o'), paths.settings('o'), `${paths.settings('o')}/apparence`, `${paths.settings('o')}/acces`,
];

describe('destinations', () => {
  it.each([...fixed, ...built])('%s has a screen', (address) => {
    expect(isScreen(address)).toBe(true);
  });

  it.each([
    '/workspace/o/team', '/workspace/o/audit', '/workspace/o/settings/team', '/workspace/o/settings/audit',
    '/workspace/o/settings/retention', '/workspace/o/events/e/outcomes', '/workspace/o/events/e/reports',
  ])('the old address %s still reaches a screen', (before) => {
    expect(isScreen(modernAddress(before) ?? before)).toBe(true);
  });

  it('sends dashboard figures to screens that show them', () => {
    const report = { events: [{ slug: 'e', registrations: { total: 2 } }] } as never;
    expect(isScreen(registrationsTarget(report, 'o'))).toBe(true);
    expect(meetingsTarget(report, 'o')).toBe('/organisation/o/evenements/e/rencontres');
    expect(meetingsTarget({ events: [] }, 'o')).toBeNull();
  });
});
