/** People, registrations, answers, consents, badges and check-ins. All addresses are fictitious. */
import { createHash, randomBytes } from 'node:crypto';
import { type PrismaClient } from '../../src/database/prisma-client';
import { scopeOf, type DemoOrganization } from './catalogue';
import { CATEGORIES, type SeededEvent } from './events';
import { daysFromNow, demoId, insert, type Row } from './keep';

const NAMES = [
  ['Amina', 'Sow'], ['Boris', 'Agbo'], ['Chantal', 'Tchibozo'], ['Désiré', 'Zinsou'], ['Estelle', 'Ahouansou'],
  ['Fabrice', 'Quenum'], ['Grâce', 'Ogoubi'], ['Hervé', 'Sagbo'], ['Inès', 'Lawani'], ['Joël', 'Gbaguidi'],
  ['Karine', 'Bio'], ['Landry', 'Hounsou'], ['Mariam', 'Traoré'], ['Noël', 'Akpovi'], ['Olga', 'Vignon'],
];

const STATUSES = ['APPROVED', 'APPROVED', 'APPROVED', 'APPROVED', 'PENDING', 'WAITLISTED', 'REJECTED'];

export interface Attendee {
  eventKey: string;
  registrationId: string;
  name: string;
}

/** Returns the approved attendees of the events that take registrations. */
export async function seedParticipants(
  prisma: PrismaClient,
  organizationId: string,
  org: DemoOrganization,
  events: SeededEvent[],
  staffId: string,
): Promise<Attendee[]> {
  const scope = scopeOf(org);
  const people: Row[] = NAMES.map(([firstName, lastName], index) => ({
    id: demoId(`person:${scope}${index}`),
    organizationId,
    firstName,
    lastName,
    email: `participant${index + 1}@demo.test`,
    organizationName: index % 3 === 0 ? 'AgriTech' : 'Indépendant',
    jobTitle: index % 3 === 0 ? 'Fondateur·rice' : 'Participant·e',
    country: 'BJ',
  }));
  const rows = { registrations: [] as Row[], answers: [] as Row[], consents: [] as Row[], badges: [] as Row[], checkIns: [] as Row[] };
  const approved: Attendee[] = [];

  for (const event of events.filter((e) => e.status !== 'DRAFT' && e.status !== 'CANCELLED')) {
    for (const [index, person] of people.entries()) {
      const name = `${event.key}:${index}`;
      const registrationId = demoId(`registration:${name}`);
      const status = STATUSES[index % STATUSES.length];
      const submittedAt = daysFromNow(Math.min(event.startOffset - 20, -2) + (index % 2));
      const decided = status !== 'PENDING';
      rows.registrations.push({
        id: registrationId,
        organizationId,
        eventId: event.id,
        personId: person.id,
        categoryId: event.categoryIds[index % CATEGORIES.length],
        reference: `DEMO-${event.shortKey.slice(0, 3).toUpperCase()}-${String(index + 1).padStart(3, '0')}`,
        status,
        submittedAt,
        decidedAt: decided ? submittedAt : null,
        decidedByUserId: decided ? staffId : null,
      });
      rows.answers.push({
        id: demoId(`answer:${name}`),
        organizationId,
        registrationId,
        fieldId: event.fieldId,
        fieldKey: 'motivation',
        value: 'Rencontrer des partenaires et présenter mon projet.',
      });
      rows.consents.push({
        id: demoId(`consent-record:${name}`),
        organizationId,
        registrationId,
        documentId: event.consentId,
        documentKey: 'data-processing',
        documentVersion: 1,
        acceptedAt: submittedAt,
      });
      if (status !== 'APPROVED') continue;

      // A random token that is never shown: staff can reissue the badge to get a usable QR.
      rows.badges.push({
        id: demoId(`badge:${name}`),
        organizationId,
        eventId: event.id,
        registrationId,
        tokenHash: createHash('sha256').update(randomBytes(32)).digest('hex'),
      });
      if (event.status === 'COMPLETED' && index % 4 !== 3) {
        rows.checkIns.push({
          id: demoId(`checkin:${name}`),
          organizationId,
          eventId: event.id,
          registrationId,
          source: index % 5 === 0 ? 'MANUAL' : 'ONLINE',
          scanId: demoId(`scan:${name}`),
          scannedAt: daysFromNow(event.startOffset, 8 + (index % 3)),
          checkedInByUserId: staffId,
        });
      }
      approved.push({ eventKey: event.key, registrationId, name: NAMES[index].join(' ') });
    }
  }

  await insert(prisma.person, people);
  await insert(prisma.registration, rows.registrations);
  await insert(prisma.registrationAnswer, rows.answers);
  await insert(prisma.consentRecord, rows.consents);
  await insert(prisma.badge, rows.badges);
  await insert(prisma.checkIn, rows.checkIns);
  return approved;
}
