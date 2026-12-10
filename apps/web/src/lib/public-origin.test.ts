import { describe, expect, it } from 'vitest';
import { publicOrigin } from './public-origin';

const own = { origin: 'http://localhost:5173', hostname: 'localhost' };
const deployed = { origin: 'https://events.example.com', hostname: 'events.example.com' };

describe('publicOrigin', () => {
  it('never shares a localhost link once the app is open to the network', () => {
    expect(publicOrigin(own, 'http://10.0.0.5:5173')).toBe('http://10.0.0.5:5173');
  });

  it('keeps the page address otherwise', () => {
    expect(publicOrigin(own, undefined)).toBe(own.origin);
    expect(publicOrigin(deployed, 'http://10.0.0.5:5173')).toBe(deployed.origin);
  });
});
