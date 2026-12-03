import { describe, expect, it } from 'vitest';
import { landingFor } from './LoginPage';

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
