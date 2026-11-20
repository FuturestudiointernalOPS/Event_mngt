import { describe, expect, it } from 'vitest';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { SUPPORT_ROLE_KEY, toSupportAccess } from './support-access';

describe('toSupportAccess', () => {
  const all = [
    CAPABILITY_KEYS.eventsView,
    CAPABILITY_KEYS.eventsCreate,
    CAPABILITY_KEYS.registrationsView,
    CAPABILITY_KEYS.registrationsErase,
    CAPABILITY_KEYS.organizationView,
    CAPABILITY_KEYS.organizationManageBranding,
  ];

  it('holds the administrator capabilities the organisation is entitled to', () => {
    const access = toSupportAccess('org-1', all);

    expect(access.support).toBe(true);
    expect(access.roleKey).toBe(SUPPORT_ROLE_KEY);
    expect(access.organizationId).toBe('org-1');
    expect(access.capabilities).toEqual(expect.arrayContaining([...all]));
  });

  it('never exceeds the organisation entitlement', () => {
    const access = toSupportAccess('org-1', [CAPABILITY_KEYS.eventsView]);

    expect(access.capabilities).toContain(CAPABILITY_KEYS.eventsView);
    expect(access.capabilities).not.toContain(CAPABILITY_KEYS.registrationsErase);
  });

  it('does not use a real membership id', () => {
    expect(toSupportAccess('org-1', all).membershipId).toBe(SUPPORT_ROLE_KEY);
  });
});
