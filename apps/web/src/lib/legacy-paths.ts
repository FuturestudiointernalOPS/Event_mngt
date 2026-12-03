/**
 * The addresses used before they were renamed. Links already shared, bookmarked or e-mailed
 * must keep working, so each one is translated to its new form.
 */
const PAGES: Record<string, string> = {
  events: '/evenements',
  login: '/connexion',
  register: '/creer-un-compte',
  'verify-email': '/verifier-email',
  'forgot-password': '/mot-de-passe-oublie',
  'reset-password': '/nouveau-mot-de-passe',
  onboarding: '/creer-mon-organisation',
  'account/security': '/mon-compte/securite',
  join: '/invitation',
  platform: '/administration',
  participant: '/mon-espace',
};

const PUBLIC_PARTS: Record<string, string> = { register: 'inscription', showcase: 'projets', wall: 'mur' };

const SECTIONS: Record<string, string> = {
  events: 'evenements',
  help: 'aide',
  settings: 'parametres',
  team: 'parametres/equipe',
  audit: 'parametres/journal',
};

const SETTINGS: Record<string, string> = {
  profile: 'profil',
  team: 'equipe',
  audit: 'journal',
  branding: 'apparence',
  retention: 'conservation',
  access: 'acces',
};

const EVENT_TABS: Record<string, string> = {
  registration: 'formulaire',
  registrations: 'inscrits',
  showcase: 'projets',
  networking: 'rencontres',
  'check-in': 'accueil',
  outcomes: 'resultats',
  reports: 'rapports',
};

const PLATFORM_TABS: Record<string, string> = {
  orgs: 'organisations',
  users: 'utilisateurs',
  audit: 'journal',
  access: 'acces',
  health: 'sante',
};

function workspacePath(slug: string, [section, item, tab]: string[]): string {
  const base = `/organisation/${slug}`;
  if (!section) return base;
  if (section === 'settings' && item) return `${base}/parametres/${SETTINGS[item] ?? item}`;
  const renamed = `${base}/${SECTIONS[section] ?? section}`;
  if (section !== 'events' || !item) return renamed;
  if (item === 'new') return `${renamed}/nouveau`;
  const event = `${renamed}/${item}`;
  const translated = tab ? EVENT_TABS[tab] : undefined;
  return translated ? `${event}/${translated}` : event;
}

function pathFor(parts: string[]): string | null {
  const [first, second, third, ...rest] = parts;
  if (!first) return null;
  if (first === 'e' && second) {
    const part = third ? PUBLIC_PARTS[third] : undefined;
    return part ? `/evenements/${second}/${part}` : `/evenements/${second}`;
  }
  if (first === 'workspace' && second) return workspacePath(second, [third, ...rest].filter(Boolean) as string[]);
  if (first === 'staff' && second && third) return `/organisation/${second}/evenements/${third}/scanner`;
  return PAGES[parts.join('/')] ?? null;
}

/** The new address for an old one, query and fragment kept; null when it was never ours. */
export function modernAddress(pathname: string, search = '', hash = ''): string | null {
  const path = pathFor(pathname.split('/').filter(Boolean));
  if (!path) return null;
  const params = new URLSearchParams(search);
  const tab = params.get('tab');
  if (path === '/administration' && tab) {
    params.delete('tab');
    params.set('onglet', PLATFORM_TABS[tab] ?? tab);
    return `${path}?${params.toString()}${hash}`;
  }
  return `${path}${search}${hash}`;
}
