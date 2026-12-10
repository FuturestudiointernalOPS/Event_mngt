import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import type { Env } from '../../config/env.validation';
import { RegistrantCookies } from './registrant-cookies';
import { RegistrantSessionService } from './registrant-session.service';
import { RegistrantTokens } from './registrant-tokens';

const SETTINGS: Record<string, unknown> = {
  JWT_ACCESS_SECRET: 'a-test-secret-that-is-long-enough-to-sign',
  JWT_ACCESS_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: 30,
  NODE_ENV: 'test',
};
const config = { get: (key: string) => SETTINGS[key] } as unknown as ConfigService<Env, true>;
const receipt = { reference: 'EP-1', status: 'APPROVED' as const, submittedAt: '2026-12-03T10:00:00.000Z', duplicate: false, badgeIssued: true, badgeCode: 'EPB:abc' };
const input = { firstName: 'Amina', lastName: 'Sow', email: 'a@example.test', answers: [], consents: [] };

function setup() {
  const row = { id: 'reg-1', reference: 'EP-1', status: 'APPROVED', submittedAt: new Date(receipt.submittedAt) };
  const findFirst = vi.fn().mockResolvedValue(row);
  const tenantTransaction = { withOrganizationScope: (_id: string, work: (tx: unknown) => unknown) => work({ registration: { findFirst } }) };
  const events = { findPublicTarget: vi.fn().mockResolvedValue({ id: 'event-1', organizationId: 'org-1', format: 'IN_PERSON', meetingUrl: null }) };
  const badges = { isCurrentCode: vi.fn().mockResolvedValue(true) };
  const tokens = new RegistrantTokens(new JwtService(), config);
  const service = new RegistrantSessionService(tenantTransaction as never, events as never, badges as never, tokens, new RegistrantCookies(tokens, config));
  const jar: Record<string, string> = {};
  const options: Record<string, unknown>[] = [];
  const response = {
    cookie: vi.fn((name: string, value: string, opts: Record<string, unknown>) => { jar[name] = value; options.push(opts); }),
    clearCookie: vi.fn((name: string) => { delete jar[name]; }),
  } as unknown as Response;
  const request = () => ({ cookies: { ...jar } }) as unknown as Request;
  return { service, tokens, jar, options, response, request, findFirst, events, badges };
}

describe('RegistrantSessionService', () => {
  it('gives the browser that registered two HttpOnly tokens, and recognises it afterwards', async () => {
    const t = setup();
    await t.service.remember(t.response, 'talent', input, receipt);

    expect(Object.keys(t.jar).sort()).toEqual(['registrant_access', 'registrant_refresh']);
    expect(t.options.every((o) => o.httpOnly === true && o.path === '/api/v1/public/events/talent')).toBe(true);
    const { registration } = await t.service.recognize(t.request(), t.response, 'talent');
    expect(registration).toMatchObject({ firstName: 'Amina', lastName: 'Sow', receipt: { reference: 'EP-1', badgeCode: 'EPB:abc' } });
  });

  it('renews both tokens when only the refresh token is left', async () => {
    const t = setup();
    await t.service.remember(t.response, 'talent', input, receipt);
    delete t.jar.registrant_access;

    const { registration } = await t.service.recognize(t.request(), t.response, 'talent');

    expect(registration?.receipt.reference).toBe('EP-1');
    expect(t.jar.registrant_access).toBeDefined();
  });

  it('knows nobody without a genuine token, and never mixes the two kinds', async () => {
    const t = setup();
    await t.service.remember(t.response, 'talent', input, receipt);
    expect(await t.tokens.read('access', t.jar.registrant_refresh)).toBeNull();
    t.jar.registrant_access = 'forged';
    t.jar.registrant_refresh = 'forged';

    expect(await t.service.recognize(t.request(), t.response, 'talent')).toEqual({ registration: null });
  });

  it('does not carry a registration over to another event', async () => {
    const t = setup();
    await t.service.remember(t.response, 'talent', input, receipt);
    t.events.findPublicTarget.mockResolvedValue({ id: 'event-2', organizationId: 'org-1', format: 'IN_PERSON', meetingUrl: null });

    expect(await t.service.recognize(t.request(), t.response, 'other')).toEqual({ registration: null });
  });

  it('forgets a cancelled registration and hides a badge that was replaced', async () => {
    const t = setup();
    await t.service.remember(t.response, 'talent', input, receipt);
    t.badges.isCurrentCode.mockResolvedValue(false);
    const replaced = await t.service.recognize(t.request(), t.response, 'talent');
    expect(replaced.registration?.receipt.badgeCode).toBeUndefined();

    t.findFirst.mockResolvedValue({ reference: 'EP-1', status: 'CANCELLED', submittedAt: new Date() });
    expect(await t.service.recognize(t.request(), t.response, 'talent')).toEqual({ registration: null });
    expect(t.jar).toEqual({});
  });
});
