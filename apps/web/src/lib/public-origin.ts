/**
 * The origin to put in links meant for other people. On the organiser's own computer the
 * page is on `localhost`, which means nothing to anyone else: when the app was opened to the
 * network, its network address is used instead.
 */
export function publicOrigin(
  page: { origin: string; hostname: string } = window.location,
  shared: string | undefined = import.meta.env.VITE_PUBLIC_WEB_URL,
): string {
  const ownComputer = page.hostname === 'localhost' || page.hostname === '127.0.0.1';
  return ownComputer && shared ? shared.replace(/\/+$/, '') : page.origin;
}
