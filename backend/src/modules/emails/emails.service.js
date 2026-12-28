import { waitUntil } from '@vercel/functions';
import { day, jobNames, plural } from '../../../../shared/format.js';
import { env, mailReady } from '../../config/env.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as chapters from '../chapters/chapters.model.js';
import * as model from './emails.model.js';
import { page, send } from './mailer.js';
import { fieldsOf, fill, wording } from './wording.js';

const size = 50;

/* Writes one email to the log and sends it. A failed email never undoes what the person just saved.
   `once` is a key that may be used a single time, so a reminder never goes out twice. `secret` keeps the link out of the log. */
export async function deliver({ kind, to, subject, body, button, once = null, secret, mailing = null, attachments }) {
  if (!to) return false;
  const title = subject.replace(/\s+/g, ' ').trim();
  const withLink = link => [body, button && `${button.label}: ${link}`].filter(Boolean).join('\n\n');
  const row = await model.insert({
    kind, once, mailing_id: mailing, to_email: to, subject: title,
    body: withLink(secret ? '(private link, not kept here)' : button?.href),
    status: mailReady ? 'failed' : 'test',
  });
  if (!row || !mailReady) return false;
  const sent = await send({ to, subject: title, html: page(body, button), text: withLink(button?.href), attachments });
  /* A failed reminder gives its key back, so the next daily run tries again */
  await model.update(row.id, sent ? { status: 'sent' } : { once: null });
  return sent;
}

/* Sends one of the automatic emails, in the admin's wording if they changed it */
export async function tell(kind, to, values, { href, ...options } = {}) {
  if (!to) return false;
  const usual = wording[kind];
  const own = await model.findWording(kind);
  if (own && !own.active && !usual.secret) return false;
  const { subject, body } = own ?? usual;
  const address = href?.startsWith('/') ? env.siteUrl + href : href;
  return deliver({
    kind, to, subject: fill(subject, values), body: fill(body, values),
    button: address && { label: usual.button ?? 'Open', href: address },
    secret: usual.secret, ...options,
  });
}

/* False when an admin turned this automatic email off */
export async function isOn(kind) {
  const own = await model.findWording(kind);
  return !own || own.active;
}

export async function log(number) {
  const rows = await model.list(size + 1, (number - 1) * size);
  const named = rows.slice(0, size).map(row => ({ ...row, title: wording[row.kind]?.title ?? 'Email from an admin' }));
  return { ready: mailReady, page: number, more: rows.length > size, rows: named };
}

export async function mailingPage() {
  const [people, places, earlier] = await Promise.all([model.mailable(), chapters.all(), model.mailings()]);
  return { ready: mailReady, people, chapters: places.map(({ id, name }) => ({ id, name })), jobs: jobNames, earlier };
}

/* An email from an admin to the people they ticked */
export async function sendMailing(me, { subject, body, to, files }) {
  const people = await model.addressees(to);
  if (!people.length) throw new Invalid('Please tick at least one person.');
  const count = plural(people.length, 'person', 'people');
  const audience = [count, files.length && `${plural(files.length, 'file')} attached`].filter(Boolean).join(', ');
  const mailing = await model.insertMailing({ member_id: me.id, subject, body, audience });
  await record(me, `Emailed ${count}: ${subject}`);
  /* A long list is sent after the request has been answered; waitUntil keeps the server awake for it on Vercel */
  waitUntil((async () => {
    for (const { name, email } of people) {
      await deliver({
        kind: 'mailing', to: email, subject: fill(subject, { name }), body: fill(body, { name }),
        mailing: mailing.id, attachments: files.length ? files : undefined,
      });
    }
  })().catch(error => console.error('Mailing:', error)));
  return mailReady
    ? `On its way to ${count}. The email log shows each one.`
    : `Written for ${count}. No sending service is set up yet, so nothing left Vmitr; you can read them in the email log.`;
}

/* Every automatic email with its usual words, the admin's own words, and the fields that can be filled in */
export async function wordingList() {
  const own = Object.fromEntries((await model.allWording()).map(row => [row.key, row]));
  return Object.entries(wording).map(([key, usual]) => ({ key, usual, own: own[key] ?? null, fields: fieldsOf(usual) }));
}

export async function saveWording(me, key, values) {
  if (!Object.hasOwn(wording, key)) throw new NotFound();
  const known = fieldsOf(wording[key]);
  const wrong = fieldsOf(values).find(word => !known.includes(word));
  if (wrong) throw new Invalid(`${wrong} cannot be filled in for this email. You can use ${known.join(', ')}.`);
  await model.saveWording({ key, ...values, active: Boolean(wording[key].secret) || values.active });
  await record(me, `Changed the email “${wording[key].title}”`);
}

export async function resetWording(me, key) {
  if (!Object.hasOwn(wording, key)) throw new NotFound();
  await model.removeWording(key);
  await record(me, `Changed the email “${wording[key].title}”`);
}
