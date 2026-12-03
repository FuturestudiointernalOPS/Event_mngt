/** `npm run dev` against Supabase (URLs of apps/api/.env) instead of the local database. Run through `npm start`. */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabaseEnv } from './supabase-env.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

let env;
try {
  env = supabaseEnv(root);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
// A launcher may export PORT for the web app; the API must keep the one from apps/api/.env.
delete env.PORT;

spawn('npm', ['run', 'dev'], { cwd: root, stdio: 'inherit', env }).on('exit', (code) => process.exit(code ?? 0));
