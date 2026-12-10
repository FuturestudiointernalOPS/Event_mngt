import { describe, expect, it } from 'vitest';
import { landingFor, reachable } from '../landing';

describe('landingFor', () => {
  it('opens the workspace for an ordinary member', () => {
    expect(landingFor('acme', false)).toBe('/organisation/acme');
  });

  it('sends a platform administrator to the console, even when they belong to a workspace', () => {
    expect(landingFor('acme', true)).toBe('/administration');
    expect(landingFor(undefined, true)).toBe('/administration');
  });

  it('sends anyone else without a workspace to onboarding', () => {
    expect(landingFor(undefined, false)).toBe('/creer-mon-organisation');
  });
});

describe('reachable', () => {
  it('keeps a requested page the account can open', () => {
    expect(reachable('/organisation/o/evenements', '/organisation/o', false)).toBe('/organisation/o/evenements');
    expect(reachable('/administration', '/administration', true)).toBe('/administration');
  });

  it('never sends an account that is not a platform admin to the console', () => {
    expect(reachable('/administration', '/creer-mon-organisation', false)).toBe('/creer-mon-organisation');
    expect(reachable('/administration?onglet=organisations', '/organisation/o', false)).toBe('/organisation/o');
  });

  it('falls back to the landing page when nothing was requested', () => {
    expect(reachable(null, '/organisation/o', false)).toBe('/organisation/o');
  });
});
