import { describe, expect, it } from 'vitest';
import { reachableUploads, resolveApiUrl } from './api-url';

const room = { protocol: 'http:', hostname: '10.50.12.207' };
const own = { protocol: 'http:', hostname: 'localhost' };

describe('resolveApiUrl', () => {
  it('follows the machine that served the page', () => {
    expect(resolveApiUrl(undefined, room)).toBe('http://10.50.12.207:4000');
    expect(resolveApiUrl(undefined, own)).toBe('http://localhost:4000');
  });

  it('never sends a visitor from the network to their own localhost', () => {
    expect(resolveApiUrl('http://localhost:4000', room)).toBe('http://10.50.12.207:4000');
  });

  it('keeps a deployed address', () => {
    expect(resolveApiUrl('https://api.example.com/', room)).toBe('https://api.example.com');
  });
});

describe('reachableUploads', () => {
  const body = '{"logoUrl":"http://localhost:4000/static/a.png"}';

  it('rewrites locally stored images for visitors on the network', () => {
    expect(reachableUploads(body, 'http://10.50.12.207:4000')).toContain('http://10.50.12.207:4000/static/a.png');
  });

  it('changes nothing on the machine itself', () => {
    expect(reachableUploads(body, 'http://localhost:4000')).toBe(body);
  });
});
