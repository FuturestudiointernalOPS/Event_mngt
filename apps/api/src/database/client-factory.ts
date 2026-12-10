import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './prisma-client';

/** For scripts outside the running API (seeds). */
export function createDatabaseClient(url: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}
