/** What the demo contains: organisations, their staff and their events. All fictitious. */
import { SYSTEM_ROLES } from '@event-platform/shared';

export interface DemoOrganization {
  slug: string;
  name: string;
  city: string;
  color: string;
}

/** The first one comes from the base seed; its ids and addresses stay as they were. */
export const ORGANIZATIONS: DemoOrganization[] = [
  { slug: 'innovation-village', name: 'Innovation Village', city: 'Cotonou', color: '#173F5F' },
  { slug: 'dakar-tech-hub', name: 'Dakar Tech Hub', city: 'Dakar', color: '#0F766E' },
  { slug: 'abidjan-startup-lab', name: 'Abidjan Startup Lab', city: 'Abidjan', color: '#B45309' },
  { slug: 'lome-agri-network', name: 'Lomé Agri Network', city: 'Lomé', color: '#3F6212' },
  { slug: 'kigali-digital-forum', name: 'Kigali Digital Forum', city: 'Kigali', color: '#6D28D9' },
  { slug: 'accra-creative-space', name: 'Accra Creative Space', city: 'Accra', color: '#BE123C' },
];

const FIRST = ['Awa', 'Koffi', 'Fatou', 'Yao', 'Nadia', 'Serge'];
const LAST = ['Dossou', 'Mensah', 'Diallo', 'Kouassi', 'Houngbo', 'Adjovi'];
const ROLES = [
  { mailbox: 'admin', role: SYSTEM_ROLES.organisationAdmin },
  { mailbox: 'evenements', role: SYSTEM_ROLES.eventManager },
  { mailbox: 'inscriptions', role: SYSTEM_ROLES.registrationManager },
  { mailbox: 'accueil', role: SYSTEM_ROLES.checkInStaff },
  { mailbox: 'programme', role: SYSTEM_ROLES.programmeManager },
  { mailbox: 'rapports', role: SYSTEM_ROLES.reportingOfficer },
];

/** Keeps ids and addresses unique per organisation. */
export const scopeOf = (org: DemoOrganization): string =>
  org.slug === 'innovation-village' ? '' : `${org.slug}:`;

export function accountsOf(org: DemoOrganization, index: number) {
  const domain = org.slug === 'innovation-village' ? 'demo.test' : `${org.slug}.demo.test`;
  return ROLES.map(({ mailbox, role }, i) => ({
    email: `${mailbox}@${domain}`,
    name: `${FIRST[(i + index) % FIRST.length]} ${LAST[(i + index * 2) % LAST.length]}`,
    role,
  }));
}

/** key, name, status, days from today, format. */
export const EVENTS = [
  ['forum', 'Forum de l’Innovation', 'COMPLETED', -45, 'IN_PERSON'],
  ['summit', 'Sommet des Startups', 'REGISTRATION_OPEN', 30, 'HYBRID'],
  ['bootcamp', 'Bootcamp Numérique', 'PUBLISHED', 60, 'ONLINE'],
  ['gala', 'Gala des Partenaires', 'DRAFT', 90, 'IN_PERSON'],
  ['hackathon', 'Hackathon Solutions Locales', 'COMPLETED', -120, 'IN_PERSON'],
  ['demoday', 'Demo Day Investisseurs', 'REGISTRATION_OPEN', 14, 'IN_PERSON'],
  ['atelier', 'Atelier Financement', 'REGISTRATION_CLOSED', 5, 'ONLINE'],
  ['mentorat', 'Journée Mentorat', 'PUBLISHED', 45, 'HYBRID'],
  ['salon', 'Salon de l’Emploi Tech', 'DRAFT', 120, 'IN_PERSON'],
  ['meetup', 'Meetup des Fondatrices', 'CANCELLED', 20, 'IN_PERSON'],
] as const;
