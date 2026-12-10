/** `--salle`: open the running app to the other devices of the same network. */
import { networkInterfaces } from 'node:os';

/** Tunnels, bridges and Apple's device links are not the network of the room. */
const VIRTUAL = /^(lo|utun|bridge|awdl|llw|anpi|ap|gif|stf|nan|docker|veth)/;

export function lanAddress(interfaces = networkInterfaces()) {
  const found = Object.entries(interfaces)
    .filter(([name]) => !VIRTUAL.test(name))
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([, addresses]) => addresses ?? [])
    .find((entry) => entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.'));
  return found?.address ?? null;
}

/** Links sent by e-mail then work on other devices, and the API accepts both addresses. */
export function roomEnv(env, address) {
  return {
    ...env,
    DEV_HOST: '0.0.0.0',
    WEB_APP_URL: `http://${address}:5173`,
    VITE_PUBLIC_WEB_URL: `http://${address}:5173`,
    CORS_ORIGINS: `http://localhost:5173,http://${address}:5173`,
  };
}
