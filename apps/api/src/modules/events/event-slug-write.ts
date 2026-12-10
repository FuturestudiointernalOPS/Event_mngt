import { randomBytes } from 'node:crypto';
import { isSlugConflict } from '../../common/utils/slug';
import type { EventWithModules } from './events.mapper';

/**
 * Create a row whose slug was generated for the user, retrying once with a random suffix
 * when that slug is already taken by another workspace.
 *
 * The tenant-scoped pre-check cannot see other tenants under row-level security, so the
 * unique index is the only authority. Retrying keeps "create" and "duplicate" working
 * without asking the user to invent a slug — but it is only correct for slugs the user
 * never saw. A slug they typed is refused instead, so their choice is never overwritten.
 */
/** The part of a transaction client needed to guard an attempt with a savepoint. */
export interface SavepointClient {
  $executeRawUnsafe(query: string): Promise<unknown>;
}

/**
 * PostgreSQL aborts the whole transaction on a unique violation, so the retry can only run
 * if the failed attempt happened inside a savepoint that is rolled back first. Without the
 * client the retry runs as-is (only correct when each attempt has its own transaction).
 */
export async function createWithFreeSlug(
  create: (slug: string) => Promise<EventWithModules>,
  slug: string,
  tx?: SavepointClient,
): Promise<EventWithModules> {
  await tx?.$executeRawUnsafe('SAVEPOINT event_slug_attempt');

  try {
    const created = await create(slug);
    await tx?.$executeRawUnsafe('RELEASE SAVEPOINT event_slug_attempt');
    return created;
  } catch (error) {
    if (!isSlugConflict(error)) {
      throw error;
    }

    await tx?.$executeRawUnsafe('ROLLBACK TO SAVEPOINT event_slug_attempt');
    return create(`${slug}-${randomBytes(3).toString('hex')}`);
  }
}
