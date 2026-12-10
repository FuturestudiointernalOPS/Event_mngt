/** Fixed ids make the demo data re-runnable: existing rows are left exactly as they are. */
import { createHash } from 'node:crypto';

export function demoId(name: string): string {
  const hex = createHash('sha256').update(`event-platform-demo:${name}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export type Row = Record<string, unknown>;

interface Insertable {
  createMany(args: never): Promise<unknown>;
}

/** Inserts the rows in one statement, skipping those that already exist. */
export async function insert(model: Insertable, rows: Row[]): Promise<void> {
  if (rows.length) await model.createMany({ data: rows, skipDuplicates: true } as never);
}

const DAY = 86_400_000;
export const daysFromNow = (days: number, hour = 9): Date => {
  const date = new Date(Date.now() + days * DAY);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
};
