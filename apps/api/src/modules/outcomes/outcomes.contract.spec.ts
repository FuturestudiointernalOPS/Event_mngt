import { describe, expect, it } from 'vitest';
import { createOutcomeRequestSchema } from '@event-platform/shared';

describe('createOutcomeRequestSchema', () => {
  it('accepts an outcome without an amount', () => {
    expect(createOutcomeRequestSchema.safeParse({ kind: 'MENTORSHIP', title: 'Mentor for 6 months' }).success).toBe(true);
  });

  it('requires a currency whenever an amount is given', () => {
    const result = createOutcomeRequestSchema.safeParse({ kind: 'FUNDING', title: 'Grant', amountCents: 100 });
    expect(result.success).toBe(false);
  });

  it('rejects a negative amount and an impossible date', () => {
    expect(createOutcomeRequestSchema.safeParse({ kind: 'FUNDING', title: 'Grant', amountCents: -1, currency: 'EUR' }).success).toBe(false);
    expect(createOutcomeRequestSchema.safeParse({ kind: 'PILOT', title: 'Pilot', occurredOn: '2027-13-40' }).success).toBe(false);
  });
});
