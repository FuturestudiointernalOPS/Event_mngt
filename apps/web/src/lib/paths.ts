/**
 * Every address of the web app, in one place. They are in French, say what the page is, and
 * name events by their readable slug rather than their database id.
 */
const workspace = (slug: string): string => `/organisation/${slug}`;
const workspaceEvent = (slug: string, event: string): string => `${workspace(slug)}/evenements/${event}`;
const publicEvent = (event: string): string => `/evenements/${event}`;

export const paths = {
  home: '/',
  catalog: '/evenements',
  signUps: '/inscriptions',
  login: '/connexion',
  createAccount: '/creer-un-compte',
  verifyEmail: '/verifier-email',
  forgotPassword: '/mot-de-passe-oublie',
  resetPassword: '/nouveau-mot-de-passe',
  onboarding: '/creer-mon-organisation',
  security: '/mon-compte/securite',
  completeProfile: '/mon-compte/faire-connaissance',
  invitation: '/invitation',
  platform: '/administration',
  platformOrganizations: '/administration?onglet=organisations',
  platformUsers: '/administration?onglet=utilisateurs',
  platformEvents: '/administration?onglet=evenements',

  publicEvent,
  publicRegistration: (event: string) => `${publicEvent(event)}/inscription`,
  publicShowcase: (event: string) => `${publicEvent(event)}/projets`,

  workspace,
  events: (slug: string) => `${workspace(slug)}/evenements`,
  newEvent: (slug: string) => `${workspace(slug)}/evenements/nouveau`,
  event: workspaceEvent,
  eventRegistrations: (slug: string, event: string) => `${workspaceEvent(slug, event)}/inscrits`,
  eventDoor: (slug: string, event: string) => `${workspaceEvent(slug, event)}/accueil`,
  scanner: (slug: string, event: string) => `${workspaceEvent(slug, event)}/scanner`,
  help: (slug: string) => `${workspace(slug)}/aide`,
  settings: (slug: string) => `${workspace(slug)}/parametres`,
};
