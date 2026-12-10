import { paths } from '@/lib/paths';
export interface ShareLink {
  key: 'page' | 'register';
  url: string;
}

/** The public addresses of an event, absolute so they can be pasted anywhere. */
export function shareLinks(origin: string, slug: string): ShareLink[] {
  const base = `${origin.replace(/\/$/, '')}${paths.publicEvent(slug)}`;
  return [
    { key: 'page', url: base },
    { key: 'register', url: `${origin.replace(/\/$/, '')}${paths.publicRegistration(slug)}` },
  ];
}

/** A link only works once the event is visible: a draft or private event answers 404. */
export function isShareable(status: string, visibility: string): boolean {
  return status !== 'DRAFT' && visibility !== 'PRIVATE';
}
