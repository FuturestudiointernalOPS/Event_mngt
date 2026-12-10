import { Injectable } from '@nestjs/common';
import { AppException } from '../../common/app-exception';
import { UserStatus } from '../../database/prisma-client';
import { PrismaService } from '../../database/prisma.service';
import { hashPassword } from './credentials';

/**
 * Accounts opened from an invitation link. The link reached the invited address, which is
 * the proof an e-mail verification would otherwise ask for.
 */
@Injectable()
export class InvitedAccountService {
  constructor(private readonly prisma: PrismaService) {}

  /** True while the address has no account somebody has confirmed. */
  async needsPassword(email: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { email }, select: { status: true } });
    return !user || user.status === UserStatus.PENDING_VERIFICATION;
  }

  /**
   * Creates the account, or takes over an unconfirmed one (whoever started it never proved
   * the address). A confirmed account is never given a new password from here.
   */
  async activate(email: string, password: string): Promise<{ userId: string }> {
    if (!(await this.needsPassword(email))) {
      throw AppException.conflict('account_exists', 'This address already has an account. Sign in to continue.');
    }

    const confirmed = {
      passwordHash: await hashPassword(password),
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    };
    const user = await this.prisma.user.upsert({
      where: { email },
      create: { email, ...confirmed },
      update: confirmed,
      select: { id: true },
    });

    return { userId: user.id };
  }
}
