import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lanAddress, roomEnv } from './room-env.mjs';

const ipv4 = (address, internal = false) => ({ family: 'IPv4', address, internal });

test('picks the Wi-Fi address, not the loopback or a tunnel', () => {
  const interfaces = { lo0: [ipv4('127.0.0.1', true)], utun4: [ipv4('100.64.0.2')], en0: [ipv4('10.50.12.207')] };
  assert.equal(lanAddress(interfaces), '10.50.12.207');
});

test('finds nothing without a network', () => {
  assert.equal(lanAddress({ lo0: [ipv4('127.0.0.1', true)], en5: [ipv4('169.254.3.4')] }), null);
});

test('allows both addresses and e-mails the network one', () => {
  const env = roomEnv({ A: '1' }, '10.0.0.5');
  assert.equal(env.WEB_APP_URL, 'http://10.0.0.5:5173');
  assert.equal(env.CORS_ORIGINS, 'http://localhost:5173,http://10.0.0.5:5173');
  assert.equal(env.VITE_PUBLIC_WEB_URL, env.WEB_APP_URL);
  assert.equal(env.DEV_HOST, '0.0.0.0');
});
