import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RegisterRequest } from '@event-platform/shared';
import { AppException } from '../../common/app-exception';
import { generateOpaqueToken, hashOpaqueToken } from '../../common/utils/tokens';
import type { Env } from '../../config/env.validation';
import { UserStatus, VerificationTokenType } from '../../database/prisma-client';
import { PrismaService } from '../../database/prisma.service';
import { EMAIL_PORT } from '../../integrations/email/email.port';
import type { EmailPort } from '../../integrations/email/email.port';
import { hashPassword } from './credentials';
import { verificationEmail } from './auth-emails';

const VERIFICATION_TOKEN_TTL_HOURS = 24;
const PASSWORD_RESET_TTL_HOURS = 0.5;

/**
 * Account creation and recovery: registration, email verification, password reset.
 *
 * Every query here is a single-table lookup or write, so it stays in the service
 * (rule R4). Sessions live in AuthService. See docs/04.
 */
@Injectable()
export class AuthRegistrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    @Inject(EMAIL_PORT) private readonly email: EmailPort,
  ) {}

  async register(input: RegisterRequest): Promise<{ accepted: true }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existing) {
      throw AppException.conflict(
        'conflict',
        'An account with this email already exists.',
      );
    }

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await hashPassword(input.password),
        displayName: input.displayName ?? null,
        status: UserStatus.PENDING_VERIFICATION,
      },
      select: { id: true, email: true },
    });

    await this.sendVerification(user);

    return { accepted: true };
  }

  /** A new link for an account still waiting for one. Silent for any other address. */
  async resendVerification(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true },
    });

    if (user?.status !== UserStatus.PENDING_VERIFICATION) {
      return;
    }

    await this.sendVerification(user);
  }

  async verifyEmail(token: string): Promise<{ verified: true }> {
    const record = await this.findUsableToken(token, VerificationTokenType.EMAIL_VERIFICATION);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { status: UserStatus.ACTIVE, emailVerifiedAt: new Date() },
      }),
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      }),
    ]);

    return { verified: true };
  }

  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true },
    });

    // Always resolve the same way: never reveal whether an account exists.
    if (!user || user.status === UserStatus.SUSPENDED) {
      return;
    }

    const token = await this.issueVerificationToken(
      user.id,
      VerificationTokenType.PASSWORD_RESET,
      PASSWORD_RESET_TTL_HOURS,
    );

    const resetUrl = `${this.config.get('WEB_APP_URL', { infer: true })}/nouveau-mot-de-passe?token=${token}`;

    await this.email.send({
      to: user.email,
      subject: 'Reset your password',
      text: [
        'A password reset was requested for this account.',
        '',
        resetUrl,
        '',
        'This link can be used once and expires in 30 minutes.',
        'If you did not request this, no action is required.',
      ].join('\n'),
    });
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const record = await this.findUsableToken(token, VerificationTokenType.PASSWORD_RESET);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: await hashPassword(password) },
      }),
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      }),
      // A reset invalidates every existing session.
      this.prisma.userSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  private async sendVerification(user: { id: string; email: string }): Promise<void> {
    const token = await this.issueVerificationToken(
      user.id,
      VerificationTokenType.EMAIL_VERIFICATION,
      VERIFICATION_TOKEN_TTL_HOURS,
    );
    const url = `${this.config.get('WEB_APP_URL', { infer: true })}/verifier-email?token=${token}`;

    await this.email.send(verificationEmail(user.email, url, VERIFICATION_TOKEN_TTL_HOURS));
  }

  private async findUsableToken(token: string, type: VerificationTokenType) {
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: hashOpaqueToken(token) },
    });

    const isUsable =
      record !== null &&
      record.type === type &&
      record.consumedAt === null &&
      record.expiresAt > new Date();

    if (!record || !isUsable) {
      throw AppException.badRequest(
        'invalid_token',
        'This link is invalid or has expired.',
      );
    }

    return record;
  }

  private async issueVerificationToken(
    userId: string,
    type: VerificationTokenType,
    ttlHours: number,
  ): Promise<string> {
    const token = generateOpaqueToken();

    await this.prisma.verificationToken.create({
      data: {
        userId,
        type,
        tokenHash: hashOpaqueToken(token),
        expiresAt: new Date(Date.now() + ttlHours * 3_600_000),
      },
    });

    return token;
  }
}
