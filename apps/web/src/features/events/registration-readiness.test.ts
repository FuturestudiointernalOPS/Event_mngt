import { describe, expect, it } from 'vitest';
import { registrationReadiness, type ReadinessInput } from './registration-readiness';

const live: ReadinessInput = {
  status: 'PUBLISHED',
  visibility: 'PUBLIC',
  enabledModules: ['registration'],
  registrationOpensAt: null,
  registrationClosesAt: null,
};

const failing = (event: Partial<ReadinessInput>, now?: Date): string[] =>
  registrationReadiness({ ...live, ...event }, now)
    .checks.filter((check) => !check.ok)
    .map((check) => check.key);

describe('registrationReadiness', () => {
  it('is open when every condition holds, unlisted included', () => {
    expect(registrationReadiness(live).open).toBe(true);
    expect(registrationReadiness({ ...live, visibility: 'UNLISTED' }).open).toBe(true);
  });

  it('does not call a private event without the module open (regression: "registration open" shown)', () => {
    const event = { status: 'REGISTRATION_OPEN', visibility: 'PRIVATE', enabledModules: ['core'] };

    expect(failing(event)).toEqual(['visible', 'module']);
  });

  it('flags drafts, closed registrations and the dates of the window', () => {
    expect(failing({ status: 'DRAFT' })).toEqual(['published']);
    expect(failing({ status: 'REGISTRATION_CLOSED' })).toEqual(['window']);
    expect(failing({ registrationOpensAt: '2027-01-01T00:00:00Z' }, new Date('2026-11-26'))).toEqual(['window']);
    expect(failing({ registrationClosesAt: '2026-01-01T00:00:00Z' }, new Date('2026-11-26'))).toEqual(['window']);
  });
});
