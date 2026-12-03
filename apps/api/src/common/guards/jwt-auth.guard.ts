import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import type { Env } from '../../config/env.validation';
import { PrismaService } from '../../database/prisma.service';
import { AppException } from '../app-exception';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { AccessTokenPayload, AuthenticatedUser } from '../types/authenticated-user';
import type { AuthenticatedRequest } from '../types/authenticated-request';

/**
 * Verifies the short-lived access token and attaches `request.user`.
 *
 * The token carries no tenant and no permissions: both are resolved per request so
 * role changes and membership removal take effect immediately. The session and the account
 * are checked on every request too, so revoking, suspending or demoting is immediate. See
 * docs/04-authentication-and-sessions.md.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) {
      throw AppException.unauthorized('unauthorized', 'Sign in to continue.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
      });

      if (payload.typ !== 'access') {
        throw new Error('Unexpected token type');
      }

      // The signature proves who issued the token, not that it is still wanted: a revoked
      // session, a suspended account or a removed administrator must stop working at once,
      // not when the 15-minute token expires. One indexed lookup keeps that promise.
      const session = await this.prisma.userSession.findUnique({
        where: { id: payload.sid },
        select: {
          revokedAt: true,
          expiresAt: true,
          user: { select: { status: true, isPlatformAdmin: true } },
        },
      });

      if (
        !session ||
        session.revokedAt !== null ||
        session.expiresAt <= new Date() ||
        session.user.status !== 'ACTIVE'
      ) {
        throw new Error('Session is no longer valid');
      }

      const user: AuthenticatedUser = {
        id: payload.sub,
        email: payload.email,
        sessionId: payload.sid,
        isPlatformAdmin: session.user.isPlatformAdmin,
      };
      request.user = user;

      return true;
    } catch {
      throw AppException.unauthorized(
        'token_expired',
        'Your session has expired. Please sign in again.',
      );
    }
  }

  private extractToken(request: AuthenticatedRequest): string | undefined {
    const header = request.headers.authorization;
    if (!header) {
      return undefined;
    }
    const [scheme, value] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !value) {
      return undefined;
    }
    return value;
  }
}
