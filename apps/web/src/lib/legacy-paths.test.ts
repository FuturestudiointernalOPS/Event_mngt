import { describe, expect, it } from 'vitest';
import { modernAddress } from './legacy-paths';

describe('modernAddress', () => {
  it.each([
    ['/e/innovation', '/evenements/innovation'],
    ['/e/innovation/register', '/evenements/innovation/inscription'],
    ['/login', '/connexion'],
    ['/register', '/creer-un-compte'],
    ['/account/security', '/mon-compte/securite'],
    ['/workspace/coton', '/organisation/coton'],
    ['/workspace/coton/events/new', '/organisation/coton/evenements/nouveau'],
    ['/workspace/coton/events/abc/registrations', '/organisation/coton/evenements/abc/inscrits'],
    ['/workspace/coton/settings/branding', '/organisation/coton/parametres/apparence'],
    ['/workspace/coton/team', '/organisation/coton/parametres/acces'],
    ['/workspace/coton/events/abc/reports', '/organisation/coton/evenements/abc'],
    ['/workspace/coton/events/abc/modules', '/organisation/coton/evenements/abc'],
    ['/staff/coton/abc/check-in', '/organisation/coton/evenements/abc/scanner'],
  ])('translates %s', (before, after) => {
    expect(modernAddress(before)).toBe(after);
  });

  it('keeps the token of an e-mailed link', () => {
    expect(modernAddress('/reset-password', '?token=x1')).toBe('/nouveau-mot-de-passe?token=x1');
    expect(modernAddress('/participant', '?credential=c')).toBe('/mon-espace?credential=c');
  });

  it('translates the console tab', () => {
    expect(modernAddress('/platform', '?tab=orgs')).toBe('/administration?onglet=organisations');
  });

  it('leaves unknown and current addresses alone', () => {
    expect(modernAddress('/nimporte')).toBeNull();
    expect(modernAddress('/evenements/innovation')).toBeNull();
    expect(modernAddress('/')).toBeNull();
  });
});
