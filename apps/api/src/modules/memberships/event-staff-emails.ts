import type { EmailMessage } from '../../integrations/email/email.port';

/** French then English: an invited person has no saved language yet. */
interface Block {
  intro: string;
  steps: string;
  action: string;
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function bilingual(to: string, subject: string, url: string, blocks: Block[]): EmailMessage {
  const text = blocks.map((block) => [block.intro, block.steps, url].join('\n\n')).join('\n\n---\n\n');
  const html = blocks
    .map(
      (block) =>
        `<p>${escapeHtml(block.intro)}</p><p>${escapeHtml(block.steps)}</p>` +
        `<p><a href="${url}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#c4314b;color:#ffffff;text-decoration:none;font-weight:600">${block.action}</a></p>`,
    )
    .join('<hr style="border:0;border-top:1px solid #dddddd;margin:24px 0">');
  return { to, subject, text, html: `<div style="font-family:Arial,sans-serif;max-width:520px;color:#222222">${html}</div>` };
}

export function staffInvitationEmail(input: { to: string; url: string; event: string; organization: string; days: number }): EmailMessage {
  const { to, url, event, organization, days } = input;
  return bilingual(to, `Check-in : ${event}`, url, [
    {
      intro: `${organization} vous invite à scanner les badges à l’entrée de « ${event} ».`,
      steps: `Ouvrez ce lien et choisissez votre mot de passe : vous arrivez ensuite sur le scanner. Si vous avez déjà un compte, connectez-vous. Le lien ne sert qu’une fois et expire dans ${days} jours.`,
      action: 'Accepter l’invitation',
    },
    {
      intro: `${organization} invites you to scan badges at the door of “${event}”.`,
      steps: `Open this link and choose your password: you then land on the scanner. If you already have an account, sign in. The link works once and expires in ${days} days.`,
      action: 'Accept the invitation',
    },
  ]);
}

export function staffAddedEmail(input: { to: string; url: string; event: string; organization: string }): EmailMessage {
  const { to, url, event, organization } = input;
  return bilingual(to, `Check-in : ${event}`, url, [
    {
      intro: `${organization} vous a ajouté à l’accueil de « ${event} ».`,
      steps: 'Connectez-vous avec votre compte pour ouvrir le scanner.',
      action: 'Ouvrir le scanner',
    },
    {
      intro: `${organization} added you to the door team of “${event}”.`,
      steps: 'Sign in with your account to open the scanner.',
      action: 'Open the scanner',
    },
  ]);
}
