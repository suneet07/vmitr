import { env } from '../../config/env.js';

const escape = value => String(value).replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]);

/* The email's look. Plain styles, because mail apps understand little else. */
export const page = (body, button) => `<div style="font:16px/1.6 system-ui,sans-serif;color:#0c1916;max-width:520px;margin:auto;padding:24px">
<img src="${env.siteUrl}/img/logo.png" alt="Vmitr" height="56" style="margin-bottom:16px">
${body.split(/\n{2,}/).map(part => `<p>${escape(part).replaceAll('\n', '<br>')}</p>`).join('')}
${button ? `<p><a href="${escape(button.href)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#066e5a;color:#fff;text-decoration:none">${escape(button.label)}</a></p>` : ''}</div>`;

/* Hands one email to Resend. True once Resend has taken it. */
export async function send(message) {
  try {
    const post = () => fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.mail.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.mail.from, ...message }),
      signal: AbortSignal.timeout(15000),
    });
    let reply = await post();
    /* The service allows a few emails each second, so a long list waits its turn */
    for (let tries = 0; reply.status === 429 && tries < 5; tries++) {
      await new Promise(done => setTimeout(done, 1100));
      reply = await post();
    }
    if (!reply.ok) console.error('Email not sent:', reply.status, await reply.text());
    return reply.ok;
  } catch (error) {
    console.error('Email not sent:', error);
    return false;
  }
}
