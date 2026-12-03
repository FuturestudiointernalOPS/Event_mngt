/**
 * Demo organisations, accounts, events and activity.
 * Run after the base seed: `npm start -- --demo`. Never use it on real data.
 * Demo accounts get DEMO_PASSWORD, or SEED_ADMIN_PASSWORD when that is not set.
 */
import 'dotenv/config';
import { SYSTEM_ROLES } from '@event-platform/shared';
import * as argon2 from 'argon2';
import { createDatabaseClient } from '../../src/database/client-factory';
import { seedAccounts, seedWorkspace } from './accounts';
import { accountsOf, ORGANIZATIONS } from './catalogue';
import { seedEvents } from './events';
import { seedNetworking } from './networking';
import { seedParticipants } from './participants';

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  const password = process.env.DEMO_PASSWORD || process.env.SEED_ADMIN_PASSWORD;
  if (!url || !password) throw new Error('Set SEED_ADMIN_PASSWORD (or DEMO_PASSWORD) in apps/api/.env.');
  if (process.env.NODE_ENV === 'production') throw new Error('Demo data is refused in production.');

  const prisma = createDatabaseClient(url);
  try {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 });
    const eventIds: string[] = [];

    for (const [index, org] of ORGANIZATIONS.entries()) {
      const organizationId = await seedWorkspace(prisma, org);
      const staff = await seedAccounts(prisma, organizationId, accountsOf(org, index), passwordHash);
      const creators = [staff[SYSTEM_ROLES.organisationAdmin], staff[SYSTEM_ROLES.eventManager]];
      const events = await seedEvents(prisma, organizationId, org, creators);
      const attendees = await seedParticipants(prisma, organizationId, org, events, staff[SYSTEM_ROLES.registrationManager]);
      await seedNetworking(prisma, organizationId, org, events, attendees, staff[SYSTEM_ROLES.programmeManager]);
      eventIds.push(...events.map((e) => e.id));
      console.info(`  ${org.name}: done`);
    }

    // Demo events created public by an earlier run leave the platform-wide catalogue too.
    await prisma.event.updateMany({
      where: { id: { in: eventIds }, visibility: 'PUBLIC' },
      data: { visibility: 'UNLISTED' },
    });

    console.info(
      `Demo ready: ${await prisma.organization.count()} organisations, ${await prisma.user.count()} accounts, ` +
        `${await prisma.event.count()} events, ${await prisma.registration.count()} registrations, ` +
        `${await prisma.event.count({ where: { visibility: 'PUBLIC' } })} public events.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
