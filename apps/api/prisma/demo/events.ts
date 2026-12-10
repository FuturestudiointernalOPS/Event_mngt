/** The events of one organisation, with modules, categories, form and consent. */
import { type PrismaClient } from '../../src/database/prisma-client';
import { EVENTS, scopeOf, type DemoOrganization } from './catalogue';
import { daysFromNow, demoId, insert, type Row } from './keep';

const MODULES = ['core', 'publishing', 'registration', 'showcase', 'meetings', 'introductions', 'checkin', 'reporting'];

export const CATEGORIES = [
  { key: 'visitor', name: 'Visiteur', capacity: 200 },
  { key: 'founder', name: 'Porteur de projet', capacity: 40 },
  { key: 'investor', name: 'Investisseur', capacity: 20 },
];

export interface SeededEvent {
  /** Unique across organisations; used to name the rows that depend on the event. */
  key: string;
  shortKey: string;
  id: string;
  status: string;
  startOffset: number;
  categoryIds: string[];
  consentId: string;
  fieldId: string;
}

export async function seedEvents(
  prisma: PrismaClient,
  organizationId: string,
  org: DemoOrganization,
  creatorIds: string[],
): Promise<SeededEvent[]> {
  const rows = { events: [] as Row[], modules: [] as Row[], categories: [] as Row[], forms: [] as Row[], fields: [] as Row[], consents: [] as Row[] };
  const seeded: SeededEvent[] = [];

  for (const [index, [shortKey, name, status, start, format]] of EVENTS.entries()) {
    const key = `${scopeOf(org)}${shortKey}`;
    const id = demoId(`event:${key}`);
    const formId = demoId(`form:${key}`);
    const fieldId = demoId(`field:${key}:motivation`);
    const consentId = demoId(`consent:${key}`);
    const categoryIds = CATEGORIES.map((c) => demoId(`category:${key}:${c.key}`));
    const draft = status === 'DRAFT';
    const online = format === 'ONLINE';

    rows.events.push({
      id,
      organizationId,
      createdByUserId: creatorIds[index % creatorIds.length],
      slug: scopeOf(org) ? `demo-${org.slug}-${shortKey}` : `demo-${shortKey}`,
      name: scopeOf(org) ? `${name} — ${org.city}` : name,
      description: `Événement de démonstration de ${org.name}.`,
      format,
      status,
      // Never listed on the platform-wide catalogue: reached by the organisation's own link.
      visibility: draft ? 'PRIVATE' : 'UNLISTED',
      timeZone: 'Africa/Porto-Novo',
      startsAt: daysFromNow(start),
      endsAt: daysFromNow(start + 1, 17),
      venueName: online ? null : org.name,
      venueAddress: online ? null : org.city,
      registrationOpensAt: daysFromNow(start - 60),
      registrationClosesAt: daysFromNow(status === 'REGISTRATION_CLOSED' ? -1 : start - 1),
      publishedAt: draft ? null : daysFromNow(Math.min(start - 60, -1)),
    });
    rows.modules.push(...MODULES.map((moduleKey) => ({ eventId: id, moduleKey, enabled: true })));
    rows.categories.push(
      ...CATEGORIES.map((c, sortOrder) => ({ id: categoryIds[sortOrder], organizationId, eventId: id, ...c, sortOrder })),
    );
    rows.forms.push({ id: formId, organizationId, eventId: id, title: `Inscription — ${name}` });
    rows.fields.push({ id: fieldId, organizationId, formId, key: 'motivation', label: 'Pourquoi souhaitez-vous participer ?', type: 'TEXTAREA' });
    rows.consents.push({
      id: consentId,
      organizationId,
      eventId: id,
      key: 'data-processing',
      title: 'Traitement des données',
      body: 'J’accepte que mes données soient utilisées pour organiser cet événement.',
      publishedAt: daysFromNow(Math.min(start - 60, -1)),
    });
    seeded.push({ key, shortKey, id, status, startOffset: start, categoryIds, consentId, fieldId });
  }

  await insert(prisma.event, rows.events);
  await insert(prisma.eventModule, rows.modules);
  await insert(prisma.participantCategory, rows.categories);
  await insert(prisma.registrationForm, rows.forms);
  await insert(prisma.registrationField, rows.fields);
  await insert(prisma.consentDocument, rows.consents);
  return seeded;
}
