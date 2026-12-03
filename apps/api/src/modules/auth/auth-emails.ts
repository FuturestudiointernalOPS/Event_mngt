import type { EmailMessage } from '../../integrations/email/email.port';

const APP_NAME = 'Outcomia';

/**
 * The message that confirms a new account, in French then English: the person has no
 * saved language yet. Nothing they typed is quoted, since anyone can type any address.
 */
export function verificationEmail(to: string, url: string, ttlHours: number): EmailMessage {
  const subject = `${APP_NAME} : confirmez votre adresse e-mail / Confirm your email address`;
  const blocks = [
    {
      intro: `Bienvenue sur ${APP_NAME}. Confirmez votre adresse e-mail pour activer votre compte.`,
      action: 'Confirmer mon adresse',
      note: `Ce lien ne sert qu’une fois et expire dans ${ttlHours} heures. Si vous n’avez pas créé de compte, ignorez ce message.`,
    },
    {
      intro: `Welcome to ${APP_NAME}. Confirm your email address to activate your account.`,
      action: 'Confirm my address',
      note: `This link works once and expires in ${ttlHours} hours. If you did not create an account, ignore this message.`,
    },
  ];

  const text = blocks.map((block) => [block.intro, url, block.note].join('\n\n')).join('\n\n---\n\n');
  const html = blocks
    .map(
      (block) =>
        `<p>${block.intro}</p>` +
        `<p><a href="${url}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#c4314b;color:#ffffff;text-decoration:none;font-weight:600">${block.action}</a></p>` +
        `<p style="color:#666666;font-size:13px">${block.note}</p>`,
    )
    .join('<hr style="border:0;border-top:1px solid #dddddd;margin:24px 0">');

  return {
    to,
    subject,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;color:#222222">${html}<p style="color:#666666;font-size:12px;word-break:break-all">${url}</p></div>`,
  };
}
