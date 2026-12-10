/** Profiles, showcase, meetings, introductions and outcomes of the demo events. */
import { type PrismaClient } from '../../src/database/prisma-client';
import { scopeOf, type DemoOrganization } from './catalogue';
import { type SeededEvent } from './events';
import { daysFromNow, demoId, insert, type Row } from './keep';
import { type Attendee } from './participants';

export async function seedNetworking(
  prisma: PrismaClient,
  organizationId: string,
  org: DemoOrganization,
  events: SeededEvent[],
  attendees: Attendee[],
  staffId: string,
): Promise<void> {
  await insert(prisma.organizationProfile, [
    {
      id: demoId(`${scopeOf(org)}organization-profile`),
      organizationId,
      name: org.name,
      description: `Incubateur à ${org.city}.`,
      sector: 'Innovation',
      moderationStatus: 'APPROVED',
      moderatedByUserId: staffId,
      moderatedAt: new Date(),
    },
  ]);
  const companyId = (await prisma.organizationProfile.findUniqueOrThrow({ where: { organizationId } })).id;
  const rows = { profiles: [] as Row[], innovations: [] as Row[], meetings: [] as Row[], introductions: [] as Row[], history: [] as Row[], outcomes: [] as Row[] };

  for (const event of events.filter((e) => attendees.some((a) => a.eventKey === e.key))) {
    const profiles: string[] = [];
    for (const [index, attendee] of attendees.filter((a) => a.eventKey === event.key).slice(0, 6).entries()) {
      const moderationStatus = index < 4 ? 'APPROVED' : 'PENDING';
      profiles.push(demoId(`profile:${event.key}:${index}`));
      rows.profiles.push({
          id: profiles[index],
          organizationId,
          eventId: event.id,
          registrationId: attendee.registrationId,
          headline: `${attendee.name} — projet à impact`,
          bio: 'Profil de démonstration.',
          company: 'AgriTech Bénin',
          visibility: 'PUBLIC',
          moderationStatus,
          submittedAt: new Date(),
      });
      if (index < 3) {
        rows.innovations.push({
          id: demoId(`innovation:${event.key}:${index}`),
          organizationId,
          eventId: event.id,
          participantProfileId: profiles[index],
          organizationProfileId: companyId,
          title: ['Irrigation solaire', 'Paiement hors ligne', 'Télémédecine rurale'][index],
          summary: 'Innovation de démonstration.',
          category: ['Agriculture', 'Fintech', 'Santé'][index],
          moderationStatus: index === 2 ? 'PENDING' : 'APPROVED',
        });
      }
    }
    if (profiles.length < 4) continue;

    for (const [index, status] of ['PROPOSED', 'ACCEPTED', event.status === 'COMPLETED' ? 'COMPLETED' : 'DECLINED'].entries()) {
      rows.meetings.push({
        id: demoId(`meeting:${event.key}:${index}`),
        organizationId,
        eventId: event.id,
        proposerProfileId: profiles[index],
        recipientProfileId: profiles[index + 1],
        status,
        proposedAt: daysFromNow(event.startOffset, 10 + index),
        note: 'Échanger sur un partenariat.',
        outcome: status === 'COMPLETED' ? 'FOLLOW_UP' : null,
      });
    }

    const introductions: string[] = [];
    for (const [index, status] of ['REQUESTED', 'ASSIGNED', 'INTRODUCED'].entries()) {
      const requestId = demoId(`introduction:${event.key}:${index}`);
      rows.introductions.push({
        id: requestId,
        organizationId,
        eventId: event.id,
        requestingProfileId: profiles[index],
        reason: 'Recherche d’un investisseur.',
        status,
        assignedToUserId: status === 'REQUESTED' ? null : staffId,
      });
      rows.history.push({
        id: demoId(`introduction-history:${event.key}:${index}`),
        organizationId,
        eventId: event.id,
        requestId,
        toStatus: status,
        actorUserId: staffId,
      });
      introductions.push(requestId);
    }

    if (event.status === 'COMPLETED') {
      for (const [index, kind] of ['FUNDING', 'PILOT', 'PARTNERSHIP'].entries()) {
        rows.outcomes.push({
          id: demoId(`outcome:${event.key}:${index}`),
          organizationId,
          eventId: event.id,
          kind,
          title: ['Financement d’amorçage', 'Pilote avec une coopérative', 'Partenariat universitaire'][index],
          profileId: profiles[index],
          introductionId: index === 0 ? introductions[2] : null,
          amountCents: index === 0 ? 1_500_000 : null,
          currency: index === 0 ? 'EUR' : null,
          occurredOn: daysFromNow(event.startOffset + 14),
          recordedByUserId: staffId,
        });
      }
    }
  }

  await insert(prisma.participantProfile, rows.profiles);
  await insert(prisma.innovation, rows.innovations);
  await insert(prisma.meeting, rows.meetings);
  await insert(prisma.introductionRequest, rows.introductions);
  await insert(prisma.introductionStatusHistory, rows.history);
  await insert(prisma.eventOutcome, rows.outcomes);
}
