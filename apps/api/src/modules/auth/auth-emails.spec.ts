import { describe, expect, it } from 'vitest';
import { verificationEmail } from './auth-emails';

describe('verificationEmail', () => {
  const url = 'http://localhost:5173/verifier-email?token=abc';
  const message = verificationEmail('new@example.com', url, 24);

  it('is addressed to the new account and names the product', () => {
    expect(message.to).toBe('new@example.com');
    expect(message.subject).toContain('Outcomia');
  });

  it('carries the link in both the plain and the formatted versions, in both languages', () => {
    for (const body of [message.text, message.html ?? '']) {
      expect(body).toContain(url);
      expect(body).toContain('Bienvenue');
      expect(body).toContain('Welcome');
      expect(body).toContain('24');
    }
    expect(message.html).toContain(`href="${url}"`);
  });
});
