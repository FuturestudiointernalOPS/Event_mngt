import { describe, expect, it } from 'vitest';
import { toIcs } from './calendar';

describe('toIcs', () => {
  const ics = toIcs(
    {
      uid: 'village',
      title: 'Village, 2027; finale',
      startsAt: '2027-03-12T09:00:00.000Z',
      endsAt: '2027-03-14T18:00:00.000Z',
      location: 'Abidjan\nHall A',
    },
    new Date('2026-11-26T12:00:00Z'),
  );

  it('writes UTC stamps and CRLF line endings', () => {
    expect(ics).toContain('DTSTART:20270312T090000Z\r\n');
    expect(ics).toContain('DTEND:20270314T180000Z\r\n');
  });

  it('escapes characters that would break the file', () => {
    expect(ics).toContain('SUMMARY:Village\\, 2027\\; finale');
    expect(ics).toContain('LOCATION:Abidjan\\nHall A');
  });

  it('leaves out what it was not given', () => {
    expect(ics).not.toContain('URL:');
  });
});
