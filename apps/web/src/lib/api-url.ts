/** Where uploads are recorded when the API runs on a developer machine. */
const LOCAL_API = 'http://localhost:4000';

interface PageAddress {
  protocol: string;
  hostname: string;
}

const isLocal = (value: string): boolean => /\/\/(localhost|127\.0\.0\.1)\b/.test(value);

/**
 * The API origin. Without a deployed address, it is the machine that served the page: a
 * colleague opening `http://192.168.1.20:5173` must not be sent to their own `localhost`.
 */
export function resolveApiUrl(configured: string | undefined, page: PageAddress): string {
  const reachedByNetwork = !isLocal(`//${page.hostname}`);
  if (configured !== undefined && !(isLocal(configured) && reachedByNetwork)) {
    return configured.replace(/\/+$/, '');
  }
  return `${page.protocol}//${page.hostname}:4000`;
}

/** Points the addresses of locally stored images at the API this page actually talks to. */
export function reachableUploads(body: string, apiUrl: string): string {
  return apiUrl === LOCAL_API ? body : body.replaceAll(`${LOCAL_API}/static/`, `${apiUrl}/static/`);
}
