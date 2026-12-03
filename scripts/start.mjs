/**
 * `npm start`: prepares the Supabase database of apps/api/.env, then runs the API and the website.
 * `-- --demo` adds demo data and `-- --seed` the base workspace.
 */
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = dirname(fileURLToPath(import.meta.url));

// A second copy would leave the website talking to the older API.
const portIsFree = await new Promise((resolve) => {
  const server = createServer()
    .once('error', () => resolve(false))
    .once('listening', () => server.close(() => resolve(true)))
    .listen(4000);
});
if (!portIsFree) {
  console.error('Port 4000 is already in use: the app is probably running. Stop it first (Ctrl+C).');
  process.exit(1);
}

try {
  execFileSync(process.execPath, [join(scripts, 'supabase-setup.mjs'), ...process.argv.slice(2)], {
    stdio: 'inherit',
  });
} catch {
  console.error('\nDatabase preparation failed (see above): the app was not started.');
  process.exit(1);
}
await import('./supabase-dev.mjs');
