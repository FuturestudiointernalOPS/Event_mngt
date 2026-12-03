import { describe, expect, it, vi } from 'vitest';
import { SmtpEmailAdapter } from './smtp-email.adapter';

const message = { to: 'ada@example.com', subject: 'Reset your password', text: 'https://app.test/reset?token=abc' };

describe('SmtpEmailAdapter', () => {
  it('sends the message, link included, from the configured sender', async () => {
    const transport = { sendMail: vi.fn().mockResolvedValue({}) };
    await new SmtpEmailAdapter('Events <no-reply@x.org>', transport).send(message);
    expect(transport.sendMail).toHaveBeenCalledWith({ from: 'Events <no-reply@x.org>', ...message });
  });

  it('raises a delivery error without repeating the server reply, so a queue can retry', async () => {
    const failure = Object.assign(new Error('535 bad password hunter2'), { code: 'EAUTH' });
    const transport = { sendMail: vi.fn().mockRejectedValue(failure) };

    const error = await new SmtpEmailAdapter('f', transport).send(message).catch((e: Error) => e);

    expect((error as Error).message).toBe('SMTP delivery failed (EAUTH)');
  });
});
