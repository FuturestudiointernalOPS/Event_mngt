import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentType, localKey, storageSettings, withEnv } from './supabase-storage-plan.mjs';

test('derives the storage addresses of the project from the pooler URL', () => {
  const settings = storageSettings('postgresql://postgres.abc:pw@aws-1-eu-west-1.pooler.supabase.com:5432/postgres');
  assert.equal(settings.S3_REGION, 'eu-west-1');
  assert.equal(settings.S3_ENDPOINT, 'https://abc.supabase.co/storage/v1/s3');
  assert.equal(settings.S3_PUBLIC_BASE_URL, 'https://abc.supabase.co/storage/v1/object/public/media');
  assert.throws(() => storageSettings('postgresql://postgres:pw@localhost:5432/db'), /pooler/);
});

test('moves only addresses served from this computer', () => {
  const api = 'http://localhost:4000';
  assert.equal(localKey(`${api}/static/org/logo.png`, api), 'org/logo.png');
  assert.equal(localKey('https://example.com/logo.png', api), null);
  assert.equal(localKey(`${api}/static/../.env`, api), null);
  assert.equal(contentType('org/logo.JPEG'), 'image/jpeg');
});

test('changes the named variables of .env and nothing else', () => {
  const text = '# keep\nSTORAGE_PROVIDER=local\nSECRET=a=b\n';
  assert.equal(
    withEnv(text, { STORAGE_PROVIDER: 's3', S3_BUCKET: 'media' }),
    '# keep\nSTORAGE_PROVIDER=s3\nSECRET=a=b\nS3_BUCKET=media\n',
  );
});
