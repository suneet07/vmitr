import { addDays, jobNames, today } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as auth from '../auth/auth.service.js';
import * as chapters from '../chapters/chapters.model.js';
import * as connections from '../connections/connections.model.js';
import { tell } from '../emails/emails.service.js';
import * as testimonials from '../testimonials/testimonials.model.js';
import * as model from './members.model.js';

/* Turns the database's own rules into something a person can act on */
const explain = error => {
  if (error.constraint_name === 'one_member_per_category') {
    throw new Invalid('This chapter already has a member in that category. Tick “Allow a second member in this category” to make an exception.');
  }
  if (error.constraint_name === 'members_email_key') throw new Invalid('Another member already uses that email address.');
  if (error.code === '23503') throw new Invalid('That chapter, category or region does not exist any more. Please reload the page.');
  throw error;
};

/* Used by other features too */
export async function someone(me, id) {
  const other = await model.findOther(id, me);
  if (!other) throw new Invalid('Please choose another active member.');
  return other;
}

export async function colleague(me, id) {
  const other = await model.findColleague(me, id);
  if (!other) throw new Invalid('Please choose an active member of your chapter, or someone you are connected with.');
  return other;
}

export async function memberOf(chapter, id) {
  const person = await model.findActiveIn(chapter.id, id);
  if (!person) throw new Invalid('Please choose an active member of this chapter.');
  return person;
}

/* For every member */
export async function directory({ q, chapter }) {
  const words = String(q ?? '').trim().slice(0, 80);
  const [open, rows] = await Promise.all([chapters.active(), model.search(words, String(chapter ?? ''))]);
  return { words, chapters: open.map(({ slug, name }) => ({ slug, name })), rows };
}

export const colleagues = me => model.colleagues(me);

export async function profile(me, id) {
  const person = await model.publicProfile(id);
  if (!person) throw new NotFound();
  const [link, said] = await Promise.all([connections.between(me.id, id), testimonials.shownFor(id)]);
  return { person, connection: link ?? null, testimonials: said };
}

/* For the leaders of a chapter */
export const forLeaders = (chapter, show) =>
  model.listForLeaders(chapter.id, show === 'renewals' ? addDays(today(), 60) : null);

/* For Vmitr admins */
const lists = ['active', 'waiting', 'suspended', 'left', 'all'];

export async function forAdmin(query) {
  const show = lists.includes(query.show) ? query.show : 'active';
  const words = String(query.q ?? '').trim().slice(0, 80);
  const chapter = String(query.chapter ?? '');
  const [places, rows] = await Promise.all([chapters.all(), model.listForAdmin({ show, chapter, words })]);
  return { show, words, chapter, chapters: places.map(({ slug, name }) => ({ slug, name })), rows };
}

export const formOptions = () => model.formOptions();

export async function forEditing(id) {
  const found = await model.findWithJobs(id);
  if (!found) throw new NotFound();
  const { auth_id: login, ...member } = found;
  return { member: { ...member, signed: Boolean(login) }, options: await model.formOptions(member) };
}

const rolesOf = (values, jobs, { regions, advises }) =>
  [...jobs.map(job => jobNames[job]), regions.length && 'regional manager', advises.length && 'chapter adviser', values.is_admin && 'Vmitr admin'].filter(Boolean).join(', ') || 'member';

export async function create(me, { values, jobs, oversight }) {
  return transaction(async db => {
    const member = await model.insert(values, db);
    await model.replaceJobs(member.id, jobs, db);
    await model.replaceOversight(member.id, oversight, db);
    await record(me, `Added ${member.name} (role: ${rolesOf(values, jobs, oversight)})`, values.chapter_id, db);
    return member;
  }).catch(explain);
}

export async function update(me, id, { values, jobs, oversight }) {
  await transaction(async db => {
    const before = await model.lock(id, db);
    if (!before) throw new Invalid('That member was not found.');
    if (before.is_admin && !values.is_admin && !(await model.hasOtherAdmin(id, db))) {
      throw new Invalid('Vmitr needs at least one admin who can sign in.');
    }
    await model.update(id, values, db);
    await model.replaceJobs(id, jobs, db);
    await model.replaceOversight(id, oversight, db);
    const changed = Object.keys(values).filter(key => values[key] !== before[key])
      .map(key => key.replace(/_id$|^is_/, '').replaceAll('_', ' ')).join(', ') || 'jobs only';
    await record(me, `Edited ${values.name} (${changed}; role: ${rolesOf(values, jobs, oversight)})`, values.chapter_id, db);
    /* Inside the transaction, so the address and the login never disagree */
    if (before.auth_id && before.email !== values.email) await auth.changeLoginEmail(before.auth_id, values.email);
  }).catch(explain);
}

/* Makes a sign-in link the admin can send by WhatsApp; it is also emailed when a sending service is set up */
export async function invite(me, id) {
  const member = await model.findActive(id);
  if (!member?.email) throw new Invalid('Only active members with an email address can be invited.');
  const href = await auth.passwordLink(member.id, 24 * 7);
  const mailed = await tell('invitation', member.email, { name: member.name }, { href });
  await record(me, `Made a sign-in link for ${member.name}`, member.chapter_id);
  return {
    message: `${mailed ? `Emailed to ${member.email}. You can also send it yourself.` : 'The link is ready to send.'} It works once, for 7 days, and replaces any earlier link.`,
    share: {
      phone: member.phone, href,
      text: `Hello ${member.name}, your Vmitr member account is ready. Choose a password here (the link works for 7 days): ${href}`,
    },
  };
}

const outcomes = {
  active: { log: 'Made {name} active', message: 'The member is active again.' },
  suspended: { log: 'Suspended {name}', message: 'Suspended. They can no longer sign in, and their category stays reserved.' },
  left: { log: 'Removed {name}', message: 'Removed. Their login is gone and their category is open again. Past entries stay in the reports.' },
};

export async function setStatus(me, id, status) {
  if (id === me.id) throw new Invalid('You cannot change your own status.');
  const member = await model.setStatus(id, status).catch(explain);
  if (!member) throw new Invalid('That member was not found.');
  if (status === 'left') {
    await transaction(async db => {
      await model.replaceJobs(id, [], db);
      await model.replaceOversight(id, { regions: [], advises: [] }, db);
    });
    await auth.removeLogin(member);
  }
  await record(me, outcomes[status].log.replace('{name}', () => member.name), member.chapter_id);
  return outcomes[status].message;
}

/* For a data deletion request */
export async function erase(me, id) {
  await transaction(async db => {
    const member = await model.lock(id, db);
    if (member?.status !== 'left') throw new Invalid('Remove the member first. Then their details can be erased.');
    await model.eraseDetails(member, db);
    await record(me, 'Erased the personal details of a former member', member.chapter_id, db);
  });
}
