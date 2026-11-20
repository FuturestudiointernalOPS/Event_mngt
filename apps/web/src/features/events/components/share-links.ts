export interface ShareLink {
  key: 'page' | 'register' | 'showcase' | 'wall';
  url: string;
}

/** The public addresses of an event, absolute so they can be pasted anywhere. */
export function shareLinks(origin: string, slug: string): ShareLink[] {
  const base = `${origin.replace(/\/$/, '')}/e/${slug}`;
  return [
    { key: 'page', url: base },
    { key: 'register', url: `${base}/register` },
    { key: 'showcase', url: `${base}/showcase` },
    { key: 'wall', url: `${base}/wall` },
  ];
}

/** A link only works once the event is visible: a draft or private event answers 404. */
export function isShareable(status: string, visibility: string): boolean {
  return status !== 'DRAFT' && visibility !== 'PRIVATE';
}
