import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loginStatement, problems } from './supabase-env.mjs';

const host = 'aws-0-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=no-verify';
const good = {
  DATABASE_URL: `postgresql://postgres.ref:owner@${host}`,
  APP_DATABASE_URL: `postgresql://platform_app.ref:app@${host}`,
};

test('accepts the two session pooler URLs', () => assert.deepEqual(problems(good), []));

test('refuses to run the API as the owner', () => {
  const found = problems({ ...good, APP_DATABASE_URL: good.DATABASE_URL });
  assert.match(found.join(), /platform_app/);
});

test('refuses the direct host, the transaction pooler and a missing sslmode', () => {
  const direct = problems({ ...good, DATABASE_URL: 'postgresql://postgres:x@db.ref.supabase.co:5432/postgres' });
  assert.match(direct.join(), /Session pooler host/);
  const found = problems({
    ...good,
    DATABASE_URL: 'postgresql://postgres.ref:x@aws-0-eu-west-1.pooler.supabase.com:6543/postgres',
  });
  assert.match(found.join(), /6543/);
  assert.match(found.join(), /no-verify/);
});

test('quotes the password safely', () => {
  assert.equal(
    loginStatement(`postgresql://platform_app.ref:a%27b%40c@${host}`),
    "ALTER ROLE platform_app LOGIN PASSWORD 'a''b@c';",
  );
});

test('refuses a password that was never filled in', () => {
  for (const password of ['ICI_MOT_DE_PASSE_INVENTE', '[YOUR-DATABASE-PASSWORD]', '[abc123]']) {
    const found = problems({ ...good, APP_DATABASE_URL: `postgresql://platform_app.ref:${password}@${host}` });
    assert.match(found.join(), /placeholder/, password);
  }
});
