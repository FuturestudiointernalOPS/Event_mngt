/**
 * Moves uploaded images to Supabase Storage and makes the API store new ones there.
 * Needs S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY in apps/api/.env (Supabase dashboard,
 * Storage > S3 access keys). Safe to run again. Local files are kept.
 */
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import pg from 'pg';
import { envFile } from './supabase-env.mjs';
import { BUCKET, contentType, localKey, publicUrl, storageSettings, withEnv } from './supabase-storage-plan.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const text = readFileSync(envFile(root), 'utf8');
const env = parseEnv(text);
const apiUrl = env.PUBLIC_API_URL || 'http://localhost:4000';
const directory = resolve(root, 'apps/api', env.LOCAL_STORAGE_DIR || './storage');
const settings = storageSettings(env.DATABASE_URL);
const quote = (name) => `"${name.replaceAll('"', '""')}"`;

const database = new pg.Client({
  connectionString: env.DATABASE_URL.replace(/\?.*$/, ''),
  ssl: { rejectUnauthorized: false },
});

/** Every text column value that still points at a file served from this computer. */
async function localReferences() {
  const columns = await database.query(
    `select table_name t, column_name c from information_schema.columns
     where table_schema = 'public' and data_type in ('text', 'character varying')`,
  );
  const found = [];
  for (const { t, c } of columns.rows) {
    const rows = await database.query(
      `select distinct ${quote(c)} v from public.${quote(t)} where starts_with(${quote(c)}, $1)`,
      [`${apiUrl.replace(/\/+$/, '')}/static/`],
    );
    for (const { v } of rows.rows) {
      const key = localKey(v, apiUrl);
      if (key) found.push({ table: t, column: c, value: v, key });
    }
  }
  return found;
}

async function upload(client, key, body) {
  await client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType(key),
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
  const reply = await fetch(publicUrl(settings.S3_PUBLIC_BASE_URL, key));
  const size = reply.ok ? (await reply.arrayBuffer()).byteLength : -1;
  if (size !== body.byteLength) throw new Error(`${key} cannot be read back (HTTP ${reply.status})`);
}

async function main() {
  await database.connect();
  const references = await localReferences();
  console.log(`Images still on this computer: ${references.length}`);
  for (const item of references) console.log(`  ${item.table}.${item.column}  ${item.key}`);

  if (!env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
    console.log('\nNothing was changed: add S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY to apps/api/.env first.');
    process.exitCode = 1;
    return;
  }

  // A file that is not here is already broken: say so, leave its address and move the rest.
  const present = references.filter((item) => existsSync(join(directory, item.key)));
  for (const item of references.filter((entry) => !present.includes(entry))) {
    console.log(`Missing on this computer, upload it again in the app: ${item.table}.${item.column}  ${item.key}`);
  }
  // Read every file before changing anything.
  const files = present.map((item) => ({ ...item, body: readFileSync(join(directory, item.key)) }));
  // Public read: these are the banners and logos shown on public pages.
  await database.query(
    `insert into storage.buckets (id, name, public) values ($1, $1, true)
     on conflict (id) do update set public = true`,
    [BUCKET],
  );
  const client = new S3Client({
    region: settings.S3_REGION,
    endpoint: settings.S3_ENDPOINT,
    forcePathStyle: true,
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
  });
  for (const file of files) await upload(client, file.key, file.body);

  await database.query('begin');
  for (const file of files) {
    await database.query(
      `update public.${quote(file.table)} set ${quote(file.column)} = $1 where ${quote(file.column)} = $2`,
      [publicUrl(settings.S3_PUBLIC_BASE_URL, file.key), file.value],
    );
  }
  await database.query('commit');

  writeFileSync(envFile(root), withEnv(text, { STORAGE_PROVIDER: 's3', ...settings }));
  console.log(`\nDone: ${files.length} image(s) now on Supabase Storage. Restart with npm start.`);
}

main()
  .catch((error) => {
    console.error(`Stopped: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => database.end());
