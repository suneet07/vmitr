import 'server-only';
import { sql } from './db';
import { siteUrl } from './people';
import { fill, wording } from './wording';

/* Without a sending service every email is still written to the log, so everything can be tried out */
export const mailReady = Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

const escape = value => String(value).replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]);

const page = (body, button) => `<div style="font:16px/1.6 system-ui,sans-serif;color:#0c1916;max-width:520px;margin:auto;padding:24px">
<img src="${siteUrl()}/img/logo.png" alt="Vmitr" height="56" style="margin-bottom:16px">
${body.split(/\n{2,}/).map(part => `<p>${escape(part).replaceAll('\n', '<br>')}</p>`).join('')}
${button ? `<p><a href="${escape(button.href)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#066e5a;color:#fff;text-decoration:none">${escape(button.label)}</a></p>` : ''}</div>`;

async function hand(message) {
  try {
    const send = () => fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM, ...message }),
      signal: AbortSignal.timeout(15000),
    });
    let reply = await send();
    /* The service allows a few emails each second, so a long list waits its turn */
    for (let tries = 0; reply.status === 429 && tries < 5; tries++) {
      await new Promise(done => setTimeout(done, 1100));
      reply = await send();
    }
    if (!reply.ok) console.error('Email not sent:', reply.status, await reply.text());
    return reply.ok;
  } catch (error) {
    console.error('Email not sent:', error);
    return false;
  }
}

/* Writes one email to the log and sends it. A failed email never undoes what the person just saved.
   `once` is a key that may be used a single time, so a reminder never goes out twice. `secret` keeps the link out of the log. */
export async function deliver({ kind, to, subject, body, button, once = null, secret, mailing = null, attachments }) {
  if (!to) return false;
  const title = subject.replace(/\s+/g, ' ').trim();
  const kept = [body, button && `${button.label}: ${secret ? '(private link, not kept here)' : button.href}`].filter(Boolean).join('\n\n');
  const [row] = await sql`insert into emails ${sql({ kind, once, mailing_id: mailing, to_email: to, subject: title, body: kept, status: mailReady ? 'failed' : 'test' })} on conflict (once) do nothing returning id`;
  if (!row || !mailReady) return false;
  const sent = await hand({ to, subject: title, html: page(body, button), text: [body, button && `${button.label}: ${button.href}`].filter(Boolean).join('\n\n'), attachments });
  /* A failed reminder gives its key back, so the next daily run tries again */
  await sql`update emails set ${sql(sent ? { status: 'sent' } : { once: null })} where id = ${row.id}`;
  return sent;
}

/* Sends one of the automatic emails, in the admin's wording if they changed it */
export async function tell(kind, to, values, { href, ...options } = {}) {
  if (!to) return false;
  const usual = wording[kind];
  const [own] = await sql`select * from wording where key = ${kind}`;
  if (own && !own.active && !usual.secret) return false;
  const { subject, body } = own ?? usual;
  return deliver({ kind, to, subject: fill(subject, values), body: fill(body, values), button: href && { label: usual.button ?? 'Open', href: href.startsWith('/') ? siteUrl() + href : href }, secret: usual.secret, ...options });
}
