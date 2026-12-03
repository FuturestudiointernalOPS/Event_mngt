/**
 * Prepares a Supabase database: migrations, runtime role, Data API lockdown and RLS.
 * Safe to run again after every migration. `--seed` also creates the demo workspace.
 */
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loginStatement, supabaseEnv } from './supabase-env.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const api = join(root, 'apps/api');

let env;
try {
  env = supabaseEnv(root);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const run = (command, input) =>
  execSync(command, { cwd: api, env, input, stdio: [input ? 'pipe' : 'inherit', 'inherit', 'inherit'] });

console.log(`Target: ${new URL(env.DATABASE_URL).host}`);
execSync('npm run build -w @event-platform/shared', { cwd: root, stdio: 'inherit' });
run('npm run db:generate');
run('npm run db:deploy');
run('npm run db:roles');
// On stdin so the password never shows in the process list or the terminal.
run('npx prisma db execute --stdin', loginStatement(env.APP_DATABASE_URL));
run('npm run db:lockdown');
run('npm run db:policies');
const demo = process.argv.includes('--demo');
if (demo || process.argv.includes('--seed')) run('npm run db:seed');
if (demo) run('npx ts-node prisma/demo/seed-demo.ts');
console.log('\nSupabase ready.\n');
