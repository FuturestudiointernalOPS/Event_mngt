import { Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import type { EmailMessage, EmailPort } from './email.port';

export interface SmtpSettings {
  host: string;
  port: number;
  /** True for implicit TLS (port 465); otherwise STARTTLS is used when the server offers it. */
  secure: boolean;
  user?: string;
  password?: string;
  from: string;
}

/** The one nodemailer method used, so tests need no server. */
export interface MailTransport {
  sendMail(mail: { from: string; to: string; subject: string; text: string; html?: string }): Promise<unknown>;
}

export function smtpTransport(settings: SmtpSettings): MailTransport {
  return createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    ...(settings.user ? { auth: { user: settings.user, pass: settings.password ?? '' } } : {}),
  });
}

/** Sends through any SMTP server (a provider's relay, a company mail server, a local catcher). */
export class SmtpEmailAdapter implements EmailPort {
  private readonly logger = new Logger(SmtpEmailAdapter.name);

  constructor(
    private readonly from: string,
    private readonly transport: MailTransport,
  ) {}

  async send(message: EmailMessage): Promise<void> {
    try {
      await this.transport.sendMail({
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        ...(message.html ? { html: message.html } : {}),
      });
    } catch (error) {
      // The address is masked and the server's reply is not logged: it can echo credentials.
      const code = (error as { code?: string }).code ?? 'unknown';
      this.logger.error(`SMTP could not deliver to ${message.to.replace(/(.).+@/, '$1***@')}: ${code}`);
      throw new Error(`SMTP delivery failed (${code})`);
    }
  }
}
