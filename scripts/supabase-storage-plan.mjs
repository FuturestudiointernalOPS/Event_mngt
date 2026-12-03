/** Pure rules of the move of uploaded images to Supabase Storage. */

export const BUCKET = 'media';

/** The S3 settings of a project, derived from its pooler database URL. No secret in here. */
export function storageSettings(databaseUrl) {
  const url = new URL(databaseUrl);
  const ref = decodeURIComponent(url.username).split('.')[1];
  const region = /^aws-\d+-(.+)\.pooler\.supabase\.com$/.exec(url.hostname)?.[1];
  if (!ref || !region) throw new Error('DATABASE_URL must be the Supabase Session pooler URL');
  const project = `https://${ref}.supabase.co/storage/v1`;
  return {
    S3_BUCKET: BUCKET,
    S3_REGION: region,
    S3_ENDPOINT: `${project}/s3`,
    S3_PUBLIC_BASE_URL: `${project}/object/public/${BUCKET}`,
  };
}

/** The storage key behind a locally served address, or null for any other value. */
export function localKey(value, publicApiUrl) {
  const prefix = `${publicApiUrl.replace(/\/+$/, '')}/static/`;
  if (!value.startsWith(prefix)) return null;
  const key = value.slice(prefix.length);
  if (!key || key.split('/').includes('..') || key.startsWith('/')) return null;
  return key;
}

export const publicUrl = (base, key) => `${base}/${key.split('/').map(encodeURIComponent).join('/')}`;

const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', svg: 'image/svg+xml' };

export const contentType = (key) => TYPES[key.split('.').pop().toLowerCase()] ?? 'application/octet-stream';

/** Sets variables in the text of a .env file, leaving every other line untouched. */
export function withEnv(text, values) {
  const pending = new Map(Object.entries(values));
  const lines = text.split('\n').map((line) => {
    const name = /^([A-Z0-9_]+)=/.exec(line)?.[1];
    if (!name || !(name in values)) return line;
    pending.delete(name);
    return `${name}=${values[name]}`;
  });
  const added = [...pending].map(([name, value]) => `${name}=${value}`);
  if (!added.length) return lines.join('\n');
  return `${lines.join('\n').replace(/\n+$/, '')}\n${added.join('\n')}\n`;
}
