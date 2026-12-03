import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { API_BASE_PATH } from '@event-platform/shared';
import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../../config/env.validation';
import { RegistrantTokens, type RegistrantClaims, type TokenUse } from './registrant-tokens';

const NAMES: Record<TokenUse, string> = { access: 'registrant_access', refresh: 'registrant_refresh' };
const USES: TokenUse[] = ['access', 'refresh'];

/**
 * The registrant's token cookies: HttpOnly, and scoped to the public routes of one event, so
 * each event is remembered separately and no other request carries them.
 */
@Injectable()
export class RegistrantCookies {
  constructor(
    private readonly tokens: RegistrantTokens,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async write(response: Response, eventSlug: string, claims: RegistrantClaims): Promise<void> {
    for (const use of USES) {
      response.cookie(NAMES[use], await this.tokens.sign(use, claims), {
        ...this.options(eventSlug),
        maxAge: this.tokens.lifetimeSeconds(use) * 1000,
      });
    }
  }

  clear(response: Response, eventSlug: string): void {
    for (const use of USES) response.clearCookie(NAMES[use], this.options(eventSlug));
  }

  read(request: Request, use: TokenUse): string | undefined {
    const value: unknown = request.cookies?.[NAMES[use]];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }

  private options(eventSlug: string): CookieOptions {
    const domain = this.config.get('COOKIE_DOMAIN', { infer: true });
    return {
      httpOnly: true,
      secure: this.config.get('NODE_ENV', { infer: true }) === 'production',
      sameSite: 'lax',
      domain: domain && domain.length > 0 ? domain : undefined,
      path: `${API_BASE_PATH}/public/events/${encodeURIComponent(eventSlug)}`,
    };
  }
}
