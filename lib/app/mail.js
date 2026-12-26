import 'server-only';
import { siteUrl } from './people';

export const mailReady = Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

const escape = value => String(value).replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]);

/* Sends one email if a sending service is set up. A failed email never undoes what the person just saved. */
export async function send(to, subject, lines, button) {
  if (!mailReady || !to) return false;
  const html = `<div style="font:16px/1.6 system-ui,sans-serif;color:#0c1916;max-width:520px;margin:auto;padding:24px">
<img src="${siteUrl()}/img/logo.png" alt="Vmitr" height="56" style="margin-bottom:16px">
${lines.map(line => `<p>${escape(line)}</p>`).join('')}
${button ? `<p><a href="${escape(button.href)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#066e5a;color:#fff;text-decoration:none">${escape(button.label)}</a></p>` : ''}</div>`;
  const plain = [...lines, button && `${button.label}: ${button.href}`].filter(Boolean).join('\n\n');
  try {
    const reply = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject: subject.replace(/\s+/g, ' '), html, text: plain }),
      signal: AbortSignal.timeout(8000),
    });
    if (!reply.ok) console.error('Email not sent:', reply.status, await reply.text());
    return reply.ok;
  } catch (error) {
    console.error('Email not sent:', error);
    return false;
  }
}
