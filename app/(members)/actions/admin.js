'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, cleanPhone, date, email, id, isDate, isEmail, isId, link, phone, Problem, text, whole } from '@/lib/app/forms';
import { jobNames, memberStatus, phoneText, plural, today } from '@/lib/app/format';
import { tell } from '@/lib/app/mail';
import { replanMeetings } from '@/lib/app/meetings';
import { passwordLink, record, removeLogin } from '@/lib/app/people';
import { loginAdmin } from '@/lib/app/supabase';

/* Turns the database's own rules into something a person can act on */
const explain = error => {
  if (error.code !== '23505') return error;
  if (error.constraint_name === 'one_member_per_category') return new Problem('This chapter already has a member in that category. Tick “Allow a second member in this category” to make an exception.');
  if (error.constraint_name === 'members_email_key') return new Problem('Another member already uses that email address.');
  return new Problem('That name is already in use.');
};

const lastAdmin = async (db, memberId) => !(await db`select from members where is_admin and status = 'active' and auth_id is not null and id <> ${memberId} limit 1`).length;

export const saveMember = action(async form => {
  const me = await requireAdmin();
  const memberId = id(form, 'id', 'the member', { optional: true });
  const chapter = id(form, 'chapter_id', 'a chapter', { optional: true });
  const values = {
    name: text(form, 'name', 'the name', { max: 100 }),
    company: text(form, 'company', 'the business name', { optional: true }),
    email: email(form, 'email'),
    phone: phone(form, 'phone'),
    chapter_id: chapter,
    category_id: id(form, 'category_id', 'a category', { optional: !chapter }),
    category_exception: form.get('category_exception') === 'yes',
    joined_on: date(form, 'joined_on', 'joining'),
    renews_on: date(form, 'renews_on', 'renewal', { optional: true }),
    is_admin: form.get('is_admin') === 'yes',
  };
  const jobs = chapter ? Object.keys(jobNames).filter(job => form.get(`job-${job}`) === 'yes') : [];
  if (!chapter && !values.is_admin) throw new Problem('Please choose a chapter. Only Vmitr admins can be without one.');

  let saved;
  try {
    saved = await sql.begin(async db => {
      let before;
      if (memberId) {
        [before] = await db`select * from members where id = ${memberId} for update`;
        if (!before) throw new Problem('That member was not found.');
        if (before.is_admin && !values.is_admin && await lastAdmin(db, memberId)) throw new Problem('Vmitr needs at least one admin who can sign in.');
      }
      const [row] = memberId ? await db`update members set ${db(values)} where id = ${memberId} returning *` : await db`insert into members ${db(values)} returning *`;
      await db`delete from jobs where member_id = ${row.id}`;
      if (jobs.length) await db`insert into jobs ${db(jobs.map(job => ({ member_id: row.id, job })))}`;
      const changed = before ? Object.keys(values).filter(key => values[key] !== before[key]).map(key => key.replace(/_id$|^is_/, '').replaceAll('_', ' ')) : [];
      const roles = [...jobs.map(job => jobNames[job]), values.is_admin && 'Vmitr admin'].filter(Boolean).join(', ') || 'member';
      await record(me, before ? `Edited ${row.name} (${changed.join(', ') || 'jobs only'}; role: ${roles})` : `Added ${row.name} (role: ${roles})`, chapter, db);
      /* Inside the transaction, so the address and the login never disagree */
      if (before?.auth_id && before.email !== values.email) {
        const { error } = await loginAdmin().updateUserById(before.auth_id, { email: values.email, email_confirm: true });
        if (error) throw error.code === 'email_exists' ? new Problem('Another login already uses that email address.') : error;
      }
      return row;
    });
  } catch (error) {
    throw explain(error);
  }
  redirect(`/dashboard/admin/members/${saved.id}?done=${memberId ? 'saved' : 'member'}`);
});

/* Makes a sign-in link the admin can send by WhatsApp; it is also emailed when a sending service is set up */
export const invite = action(async form => {
  const me = await requireAdmin();
  const [member] = await sql`select * from members where id = ${id(form, 'id', 'the member')} and status = 'active'`;
  if (!member?.email) throw new Problem('Only active members with an email address can be invited.');
  const href = await passwordLink(member.id, 24 * 7);
  const mailed = await tell('invitation', member.email, { name: member.name }, { href });
  await record(me, `Made a sign-in link for ${member.name}`, member.chapter_id);
  return {
    done: `${mailed ? `Emailed to ${member.email}. You can also send it yourself.` : 'The link is ready to send.'} It works once, for 7 days, and replaces any earlier link.`,
    share: { phone: member.phone, href, text: `Hello ${member.name}, your Vmitr member account is ready. Choose a password here (the link works for 7 days): ${href}` },
  };
});

export const setStatus = action(async form => {
  const me = await requireAdmin();
  const status = choice(form, 'status', 'a status', Object.keys(memberStatus));
  const memberId = id(form, 'id', 'the member');
  if (memberId === me.id) throw new Problem('You cannot change your own status.');
  let member;
  try {
    [member] = await sql`update members set status = ${status}, left_on = ${status === 'left' ? sql`india_today()` : null} where id = ${memberId} and email is not null returning *`;
  } catch (error) {
    throw explain(error);
  }
  if (!member) throw new Problem('That member was not found.');
  if (status === 'left') {
    await sql`delete from jobs where member_id = ${memberId}`;
    await sql`delete from password_links where member_id = ${memberId}`;
    await removeLogin(member);
  }
  await record(me, { active: `Made ${member.name} active`, suspended: `Suspended ${member.name}`, left: `Removed ${member.name}` }[status], member.chapter_id);
  revalidatePath('/dashboard', 'layout');
  return { done: { active: 'The member is active again.', suspended: 'Suspended. They can no longer sign in, and their category stays reserved.', left: 'Removed. Their login is gone and their category is open again. Past entries stay in the reports.' }[status] };
});

/* For a data deletion request: clears who the person was, while totals in old reports stay right */
export const erase = action(async form => {
  const me = await requireAdmin();
  const memberId = id(form, 'id', 'the member');
  if (form.get('confirm') !== 'ERASE') throw new Problem('Type ERASE to confirm.');
  await sql.begin(async db => {
    const [member] = await db`select * from members where id = ${memberId} and status = 'left' for update`;
    if (!member) throw new Problem('Remove the member first. Then their details can be erased.');
    await db`delete from images where member_id = ${memberId}`;
    await db`delete from change_requests where member_id = ${memberId}`;
    await db`update members set name = 'Former member', company = '', email = null, phone = '', about = '', keywords = '', ideal_referral = '', weekly_ask = '', website = '', city = '', gstin = '', pan = '', photo_id = null, logo_id = null, card_public = false where id = ${memberId}`;
    await db`update referrals set contact_name = 'Erased', contact_phone = '', contact_email = '', introduced = '', note = '' where giver_id = ${memberId} or receiver_id = ${memberId}`;
    await db`update business set note = '' where member_id = ${memberId}`;
    await db`update one_to_ones set notes = '', place = '' where member_id = ${memberId} or other_id = ${memberId}`;
    await db`update testimonials set text = '', shown = false where from_id = ${memberId} or to_id = ${memberId}`;
    await db`delete from connections where asked_by = ${memberId} or asked = ${memberId}`;
    await db`delete from messages where from_id = ${memberId} or to_id = ${memberId}`;
    await db`delete from posts where member_id = ${memberId}`;
    await db`delete from group_members where member_id = ${memberId}`;
    await db`delete from feedback where member_id = ${memberId}`;
    await db`delete from emails where to_email = ${member.email}`;
    await db`update applications set name = 'Erased', company = '', email = '', phone = '', gstin = '', about = '', experience = '', note = '' where member_id = ${memberId}`;
    await db`update activity set what = replace(what, ${member.name}, 'a former member') where what like ${`%${member.name.replace(/[\\%_]/g, '\\$&')}%`}`;
    await record(me, 'Erased the personal details of a former member', member.chapter_id, db);
  });
  redirect('/dashboard/admin/members?done=erased');
});

export const answerRequest = action(async form => {
  const me = await requireAdmin();
  const answer = choice(form, 'answer', 'an answer', ['approved', 'declined']);
  try {
    await sql.begin(async db => {
      const [request] = await db`update change_requests set status = ${answer} where id = ${id(form, 'id', 'the request')} and status = 'waiting' returning *`;
      if (!request) throw new Problem('That request was already answered.');
      const [member] = await db`select name, chapter_id from members where id = ${request.member_id}`;
      if (answer === 'approved') await db`update members set ${db({ [request.field === 'category' ? 'category_id' : request.field]: request.value })} where id = ${request.member_id}`;
      await record(me, `${answer === 'approved' ? 'Approved' : 'Declined'} a ${request.field} change for ${member.name}`, member.chapter_id, db);
    });
  } catch (error) {
    if (error.constraint_name === 'one_member_per_category') throw new Problem('The chapter already has a member in that category. Open the member and allow an exception first.');
    throw error;
  }
  revalidatePath('/dashboard', 'layout');
  return { done: 'Answered' };
});

const slugOf = name => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export const saveChapter = action(async form => {
  const me = await requireAdmin();
  const chapterId = id(form, 'id', 'the chapter', { optional: true });
  const start = String(form.get('meeting_time') ?? '');
  if (!/^([01]\d|2[0-3]):[0-5]\d/.test(start)) throw new Problem('Please choose the meeting time.');
  const values = {
    name: text(form, 'name', 'the chapter name', { max: 80 }),
    area: text(form, 'area', 'the area', { max: 80, optional: true }),
    meeting_day: whole(form, 'meeting_day', 'the meeting day', 0, 6),
    meeting_time: start,
    venue: text(form, 'venue', 'the venue', { max: 300 }),
    map_link: link(form, 'map_link', 'the map link') || null,
    active: form.get('active') === 'yes',
  };
  const slug = slugOf(values.name);
  if (!slug) throw new Problem('Please use some English letters or numbers in the chapter name.');
  try {
    await sql.begin(async db => {
      const [chapter] = chapterId ? await db`update chapters set ${db(values)} where id = ${chapterId} returning id` : await db`insert into chapters ${db({ ...values, slug })} returning id`;
      if (!chapter) throw new Problem('That chapter was not found.');
      if (chapterId) await replanMeetings(db, chapter.id);
      await record(me, `${chapterId ? 'Edited' : 'Created'} the ${values.name} chapter`, chapter.id, db);
    });
  } catch (error) {
    throw explain(error);
  }
  redirect('/dashboard/admin/chapters?done=chapter');
});

export const saveCategory = action(async form => {
  const me = await requireAdmin();
  const categoryId = id(form, 'id', 'the category', { optional: true });
  const name = text(form, 'name', 'the category name', { max: 80 });
  const family = text(form, 'family', 'the related group', { max: 60, optional: true });
  const active = !categoryId || form.get('active') === 'yes';
  try {
    if (categoryId) await sql`update categories set name = ${name}, family = ${family}, active = ${active} where id = ${categoryId}`;
    else await sql`insert into categories (name, family) values (${name}, ${family})`;
  } catch (error) {
    throw explain(error);
  }
  await record(me, `${categoryId ? 'Edited' : 'Added'} the category ${name}`);
  revalidatePath('/dashboard/admin/categories');
  return { done: 'Saved' };
});

/* Checks every row of a pasted or uploaded list. Nothing is saved unless every row is right and `save` is true. */
export async function importMembers(chapterId, rows, save) {
  const me = await requireAdmin();
  if (!isId(chapterId) || !Array.isArray(rows) || !rows.length || rows.length > 500) return { error: 'Please choose a chapter and a list of up to 500 members.' };
  const [chapter] = await sql`select id, name from chapters where id = ${chapterId}`;
  if (!chapter) return { error: 'That chapter was not found.' };
  const categories = new Map((await sql`select id, lower(name) as name from categories`).map(row => [row.name, row.id]));
  const emails = new Set((await sql`select email from members where email is not null`).map(row => row.email));
  const seats = new Set((await sql`select category_id from members where chapter_id = ${chapterId} and status <> 'left' and not category_exception`).map(row => row.category_id));
  const added = new Set();

  const checked = rows.map(raw => {
    const cell = key => String(raw?.[key] ?? '').trim().slice(0, 200);
    const row = { name: cell('name'), company: cell('company'), email: cell('email').toLowerCase(), phone: cleanPhone(cell('phone')), category: cell('category'), renews_on: cell('renews_on') };
    const problems = [];
    const seat = categories.get(row.category.toLowerCase()) ?? row.category.toLowerCase();
    if (!row.name) problems.push('name is missing');
    if (!isEmail(row.email)) problems.push('email is missing or wrong');
    else if (emails.has(row.email)) problems.push('email is already used');
    if (!row.phone) problems.push('phone number is missing or wrong');
    if (!row.category) problems.push('category is missing');
    else if (seats.has(seat)) problems.push('category is already taken in this chapter');
    if (row.renews_on && !isDate(row.renews_on)) problems.push('renewal date should look like 2027-03-31');
    emails.add(row.email);
    seats.add(seat);
    if (row.category && !categories.has(row.category.toLowerCase())) added.add(row.category);
    return { ...row, phone: row.phone ? phoneText(row.phone) : cell('phone'), stored: row.phone, problems };
  });
  const result = { rows: checked, newCategories: [...added] };
  if (!save || checked.some(row => row.problems.length)) return result;

  try {
    await sql.begin(async db => {
      for (const name of added) {
        const [row] = await db`insert into categories (name) values (${name}) on conflict do nothing returning id`;
        if (row) categories.set(name.toLowerCase(), row.id);
      }
      await db`insert into members ${db(checked.map(row => ({ chapter_id: chapterId, name: row.name, company: row.company, email: row.email, phone: row.stored, category_id: categories.get(row.category.toLowerCase()), renews_on: row.renews_on || null, joined_on: today() })))}`;
      await record(me, `Imported ${plural(checked.length, 'member')} from a list`, chapterId, db);
    });
  } catch (error) {
    console.error(error);
    return { ...result, error: 'The list could not be saved, and no one was added. Please check it again.' };
  }
  revalidatePath('/dashboard', 'layout');
  return { saved: checked.length };
}
