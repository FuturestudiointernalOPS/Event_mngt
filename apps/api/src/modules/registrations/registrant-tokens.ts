import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ttlToSeconds } from '../../common/utils/tokens';
import type { Env } from '../../config/env.validation';

export type TokenUse = 'access' | 'refresh';

/** What the two tokens remember: only what this browser itself sent or already received. */
export interface RegistrantClaims {
  registrationId: string;
  eventId: string;
  firstName: string;
  lastName: string;
  categoryKey: string | null;
  badgeCode: string | null;
}

/**
 * Access and refresh tokens of a registrant, who has no account.
 *
 * Each use is signed with its own key derived from the server secret, so one can never be
 * accepted as the other, nor as the access token of a signed-in user.
 */
@Injectable()
export class RegistrantTokens {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  lifetimeSeconds(use: TokenUse): number {
    return use === 'access'
      ? ttlToSeconds(this.config.get('JWT_ACCESS_TTL', { infer: true }))
      : this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * 86_400;
  }

  sign(use: TokenUse, claims: RegistrantClaims): Promise<string> {
    return this.jwt.signAsync(
      { registrant: claims },
      { secret: this.secret(use), expiresIn: this.lifetimeSeconds(use) },
    );
  }

  /** The claims of a genuine, unexpired token of this use; otherwise null. */
  async read(use: TokenUse, token: string | undefined): Promise<RegistrantClaims | null> {
    if (!token) return null;
    try {
      const payload = await this.jwt.verifyAsync<{ registrant?: RegistrantClaims }>(token, {
        secret: this.secret(use),
      });
      return payload.registrant ?? null;
    } catch {
      return null;
    }
  }

  private secret(use: TokenUse): string {
    return createHmac('sha256', this.config.get('JWT_ACCESS_SECRET', { infer: true }))
      .update(`registrant-${use}`)
      .digest('hex');
  }
}
