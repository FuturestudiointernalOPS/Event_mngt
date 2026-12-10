import type { Outcome, OutcomeKind, OutcomeList } from '@event-platform/shared';
import type { OutcomeRow } from './outcomes.repository';

const KINDS: OutcomeKind[] = ['FUNDING', 'PILOT', 'PARTNERSHIP', 'MENTORSHIP', 'OTHER'];

export function toOutcome(row: OutcomeRow): Outcome {
  const person = row.profile?.registration.person;
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    profileId: row.profileId,
    profileName: person ? `${person.firstName} ${person.lastName}`.trim() : null,
    amountCents: row.amountCents,
    currency: row.currency,
    notes: row.notes,
    occurredOn: row.occurredOn ? row.occurredOn.toISOString().slice(0, 10) : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** One summary line per kind, including kinds with nothing recorded yet. */
export function toOutcomeList(
  rows: OutcomeRow[],
  sums: { kind: OutcomeKind; count: number; amountCents: number }[],
): OutcomeList {
  return {
    items: rows.map(toOutcome),
    summary: KINDS.map((kind) => {
      const found = sums.find((entry) => entry.kind === kind);
      return { kind, count: found?.count ?? 0, amountCents: found?.amountCents ?? 0 };
    }),
  };
}
