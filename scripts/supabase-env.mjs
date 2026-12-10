/** Reading and checking the database URLs of apps/api/.env, shared by the start scripts. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

export const envFile = (root) => join(root, 'apps/api/.env');

const readValues = (root) => (existsSync(envFile(root)) ? parseEnv(readFileSync(envFile(root), 'utf8')) : {});

/** Returns every problem at once; an empty list means the two URLs are usable. */
export function problems({ DATABASE_URL, APP_DATABASE_URL }) {
  const found = [];
  const parse = (name, value) => {
    if (!value) return found.push(`${name} is empty`);
    let url;
    try {
      url = new URL(value);
    } catch {
      return found.push(`${name} is not a valid URL (percent-encode special characters in the password)`);
    }
    if (!/^postgres(ql)?:$/.test(url.protocol)) found.push(`${name} must start with postgresql://`);
    if (/^db\..+\.supabase\.co$/.test(url.hostname)) found.push(`${name}: use the Session pooler host`);
    if (url.port === '6543') found.push(`${name}: use the Session pooler (port 5432), not 6543`);
    if (url.hostname.endsWith('.supabase.com') && url.searchParams.get('sslmode') !== 'no-verify')
      found.push(`${name} needs ?sslmode=no-verify`);
    if (!url.password) found.push(`${name} has no password`);
    if (/ICI_MOT_DE_PASSE|YOUR-|%5B|%5D/.test(url.password))
      found.push(`${name}: replace the password placeholder (without brackets)`);
    return url;
  };
  const owner = parse('DATABASE_URL', DATABASE_URL);
  const app = parse('APP_DATABASE_URL', APP_DATABASE_URL);
  if (typeof app === 'object' && roleOf(app) !== 'platform_app')
    found.push('APP_DATABASE_URL must connect as platform_app (platform_app.<project-ref> on the pooler)');
  if (typeof owner === 'object' && roleOf(owner) === 'platform_app')
    found.push('DATABASE_URL must be the owner, not platform_app');
  return found;
}

/** The pooler username is `<role>.<project-ref>`. */
const roleOf = (url) => decodeURIComponent(url.username).split('.')[0];

/** SQL that gives the runtime role the password found in APP_DATABASE_URL. */
export function loginStatement(appUrl) {
  const password = decodeURIComponent(new URL(appUrl).password).replaceAll("'", "''");
  return `ALTER ROLE platform_app LOGIN PASSWORD '${password}';`;
}

/** Environment pointing every process at the databases of apps/api/.env. */
export function supabaseEnv(root) {
  const { DATABASE_URL, APP_DATABASE_URL, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = readValues(root);
  const found = problems({ DATABASE_URL, APP_DATABASE_URL });
  if (found.length) throw new Error(`apps/api/.env:\n- ${found.join('\n- ')}`);
  const seed = SEED_ADMIN_EMAIL ? { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } : {};
  return { ...process.env, DATABASE_URL, APP_DATABASE_URL, ...seed };
}
