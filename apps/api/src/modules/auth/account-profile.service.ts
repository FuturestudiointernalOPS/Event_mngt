import { Injectable } from '@nestjs/common';
import type { AccountGoal, AccountProfile, AccountProfileChanges } from '@event-platform/shared';
import { PrismaService } from '../../database/prisma.service';

const PROFILE_SELECT = {
  displayName: true,
  companyName: true,
  jobTitle: true,
  sector: true,
  phone: true,
  country: true,
  city: true,
  bio: true,
  websiteUrl: true,
  goal: true,
  profileCompletedAt: true,
} as const;

/** The signed-in person's own description. Single-table reads and writes (rule R4). */
@Injectable()
export class AccountProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async read(userId: string): Promise<AccountProfile> {
    return toProfile(await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PROFILE_SELECT }));
  }

  /** The user id comes from the session, never from the request: nobody edits someone else. */
  async save(userId: string, changes: AccountProfileChanges): Promise<AccountProfile> {
    const current = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PROFILE_SELECT });
    const row = await this.prisma.user.update({
      where: { id: userId },
      data: { ...changes, profileCompletedAt: current.profileCompletedAt ?? new Date() },
      select: PROFILE_SELECT,
    });
    return toProfile(row);
  }
}

type Row = Omit<AccountProfile, 'goal' | 'completed'> & { goal: string | null; profileCompletedAt: Date | null };

function toProfile({ profileCompletedAt, goal, ...rest }: Row): AccountProfile {
  return { ...rest, goal: goal as AccountGoal | null, completed: profileCompletedAt !== null };
}
