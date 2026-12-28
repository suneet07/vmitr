import { sql } from '../../config/database.js';
import { likeOf } from '../../utils/checks.js';

/* One member */
export const find = async (id, db = sql) => (await db`select * from members where id = ${id}`)[0];
export const lock = async (id, db) => (await db`select * from members where id = ${id} for update`)[0];
export const insert = async (values, db = sql) => (await db`insert into members ${db(values)} returning *`)[0];
export const update = async (id, values, db = sql) =>
  (await db`update members set ${db(values)} where id = ${id} returning *`)[0];

export const findActive = async id => (await sql`select * from members where id = ${id} and status = 'active'`)[0];

/* Another active member, for messages, testimonials and connections */
export const findOther = async (id, me) => (await sql`
  select id, name, email, chapter_id from members where id = ${id} and status = 'active' and id <> ${me.id}`)[0];

export const findWithJobs = async id => (await sql`
  select *, array(select job from jobs where member_id = members.id) as jobs,
    array(select region_id from region_managers where member_id = members.id) as regions,
    array(select chapter_id from chapter_advisers where member_id = members.id) as advises
  from members where id = ${id}`)[0];

export const emailTaken = async (email, db = sql) => (await db`select from members where email = ${email}`).length > 0;

/* A chapter has one member for each category, unless an admin allowed an exception */
export const seatTaken = async (chapterId, categoryId, db = sql) => (await db`
  select from members
  where chapter_id = ${chapterId} and category_id = ${categoryId} and status <> 'left' and not category_exception limit 1`).length > 0;

/* Jobs in the chapter */
export async function replaceJobs(memberId, jobs, db) {
  await db`delete from jobs where member_id = ${memberId}`;
  if (jobs.length) await db`insert into jobs ${db(jobs.map(job => ({ member_id: memberId, job })))}`;
}

/* The regions they manage and the chapters they advise */
export async function replaceOversight(memberId, { regions, advises }, db) {
  await db`delete from region_managers where member_id = ${memberId}`;
  await db`delete from chapter_advisers where member_id = ${memberId}`;
  if (regions.length) await db`insert into region_managers ${db(regions.map(id => ({ member_id: memberId, region_id: id })))}`;
  if (advises.length) await db`insert into chapter_advisers ${db(advises.map(id => ({ member_id: memberId, chapter_id: id })))}`;
}

export const hasOtherAdmin = async (memberId, db) => (await db`
  select from members where is_admin and status = 'active' and auth_id is not null and id <> ${memberId} limit 1`).length > 0;

/* Someone with an erased record has no email address and cannot come back */
export const setStatus = async (id, status) => (await sql`
  update members set status = ${status}, left_on = ${status === 'left' ? sql`india_today()` : null}
  where id = ${id} and email is not null returning *`)[0];

/* The members of one chapter */
export const activeIn = chapterId => sql`
  select id, name, email from members where chapter_id = ${chapterId} and status = 'active' order by name`;

export const findActiveIn = async (chapterId, id) => (await sql`
  select id, name, email from members where id = ${id} and chapter_id = ${chapterId} and status = 'active'`)[0];

export const belongsTo = async (chapterId, id) =>
  (await sql`select from members where id = ${id} and chapter_id = ${chapterId}`).length > 0;

export const findByInviteCode = async (code, chapterId) => (await sql`
  select id from members where invite_code = ${code} and chapter_id = ${chapterId} and status = 'active'`)[0];

/* The leaders who hold one of these jobs */
export const leadersOf = (chapterId, jobs) => sql`
  select m.id, m.name, m.email from members m
  where m.chapter_id = ${chapterId} and m.status = 'active'
    and exists (select from jobs where member_id = m.id and job in ${sql(jobs)})`;

export const listForLeaders = (chapterId, renewsBefore) => sql`
  select m.id, m.name, m.company, m.phone, m.photo_id, m.status, m.renews_on, k.name as category,
    array(select job from jobs where member_id = m.id) as jobs
  from members m left join categories k on k.id = m.category_id
  where m.chapter_id = ${chapterId} and m.status <> 'left' ${renewsBefore ? sql`and m.renews_on <= ${renewsBefore}` : sql``}
  order by ${renewsBefore ? sql`m.renews_on,` : sql``} m.name`;

/* Members who agreed to be named on the chapter's public page */
export const publicIn = chapterId => sql`
  select m.id, m.name, m.company, m.photo_id, m.invite_code, k.name as category
  from members m left join categories k on k.id = m.category_id
  where m.chapter_id = ${chapterId} and m.status = 'active' and m.card_public order by m.name`;

/* Who a member can exchange entries with: their own chapter, and people elsewhere they are connected with */
const reachable = me => sql`
  m.status = 'active' and m.id <> ${me.id} and (m.chapter_id = ${me.chapter_id} or exists (
    select from connections
    where accepted and ((asked_by = m.id and asked = ${me.id}) or (asked = m.id and asked_by = ${me.id}))))`;

export const findColleague = async (me, id) =>
  (await sql`select id, name, email from members m where id = ${id} and ${reachable(me)}`)[0];

export const colleagues = me => sql`
  select m.id, m.name, m.company, k.name as category, case when m.chapter_id <> ${me.chapter_id} then c.name end as elsewhere
  from members m left join categories k on k.id = m.category_id left join chapters c on c.id = m.chapter_id
  where ${reachable(me)} order by m.chapter_id <> ${me.chapter_id}, m.name`;

/* The member directory. Finds part of a word, and words spelled a little differently. */
export function search(words, chapter) {
  const like = likeOf(words);
  const all = sql`concat_ws(' ', m.name, m.company, k.name, m.keywords, m.city)`;
  return sql`
    select m.id, m.name, m.company, m.phone, m.photo_id, m.city, m.weekly_ask, k.name as category, c.name as chapter
    from members m join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
    where m.status = 'active' ${chapter ? sql`and c.slug = ${chapter}` : sql``}
      ${words ? sql`and (${all} ilike ${like} or word_similarity(${words}, ${all}) > 0.4)` : sql``}
    order by ${words ? sql`(${all} ilike ${like}) desc, word_similarity(${words}, ${all}) desc,` : sql``} m.name limit 120`;
}

/* What every signed-in member can see of another. The PAN and the renewal date are private, so they are not here. */
export const publicProfile = async id => (await sql`
  select m.id, m.name, m.company, m.phone, m.email, m.photo_id, m.logo_id, m.city, m.about, m.keywords, m.ideal_referral,
    m.weekly_ask, m.weekly_ask_on, m.introduction, m.website, m.video, m.linkedin, m.instagram, m.facebook, m.gstin, m.joined_on,
    m.chapter_id, k.name as category, c.name as chapter, array(select id from images where member_id = m.id and gallery order by id) as gallery
  from members m left join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
  where m.id = ${id} and m.status = 'active'`)[0];

/* The admin's list. `show` is a status, 'waiting' for members who have not signed in yet, or 'all'. */
export const listForAdmin = ({ show, chapter, words }) => sql`
  select m.id, m.name, m.company, m.email, m.status, m.is_admin, m.renews_on, m.auth_id is not null as signed,
    k.name as category, c.name as chapter, array(select job from jobs where member_id = m.id) as jobs,
    exists (select from region_managers where member_id = m.id) as manages, exists (select from chapter_advisers where member_id = m.id) as advises
  from members m left join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
  where ${show === 'all' ? sql`true` : show === 'waiting' ? sql`m.status = 'active' and m.auth_id is null` : sql`m.status = ${show}`}
    ${chapter ? sql`and c.slug = ${chapter}` : sql``}
    ${words ? sql`and concat_ws(' ', m.name, m.company, m.email, m.phone, k.name) ilike ${likeOf(words)}` : sql``}
  order by m.name limit 500`;

/* Choices for the admin's form. A closed chapter or hidden category stays in the list for a member who has it. */
export const formOptions = async member => {
  const [chapters, categories, regions, people] = await Promise.all([
    sql`select id, name from chapters where active or id = ${member?.chapter_id ?? null} order by name`,
    sql`select id, name from categories where active or id = ${member?.category_id ?? null} order by name`,
    sql`select id, name from regions order by name`,
    sql`select id, name from members where status <> 'left' and email is not null and id is distinct from ${member?.id ?? null} order by name`,
  ]);
  return { chapters, categories, regions, people };
};

/* Clears who a former member was, in every table. Counts and amounts stay, so old reports do not change. */
export async function eraseDetails(member, db) {
  const { id } = member;
  await db`delete from images where member_id = ${id}`;
  await db`delete from change_requests where member_id = ${id}`;
  await db`
    update members set name = 'Former member', company = '', email = null, phone = '', about = '', keywords = '', ideal_referral = '',
      weekly_ask = '', website = '', city = '', gstin = '', pan = '', photo_id = null, logo_id = null, card_public = false,
      introduction = '', video = '', linkedin = '', instagram = '', facebook = ''
    where id = ${id}`;
  await db`
    update referrals set contact_name = 'Erased', contact_phone = '', contact_email = '', introduced = '', note = ''
    where giver_id = ${id} or receiver_id = ${id}`;
  await db`update business set note = '' where member_id = ${id}`;
  await db`update one_to_ones set notes = '', place = '' where member_id = ${id} or other_id = ${id}`;
  await db`update testimonials set text = '', shown = false where from_id = ${id} or to_id = ${id}`;
  await db`delete from connections where asked_by = ${id} or asked = ${id}`;
  await db`delete from messages where from_id = ${id} or to_id = ${id}`;
  await db`delete from posts where member_id = ${id}`;
  await db`delete from group_members where member_id = ${id}`;
  await db`delete from feedback where member_id = ${id}`;
  await db`delete from renewal_reviews where member_id = ${id}`;
  await db`delete from course_assignments where member_id = ${id}`;
  await db`delete from emails where to_email = ${member.email}`;
  await db`
    update applications set name = 'Erased', company = '', email = '', phone = '', gstin = '', about = '', experience = '', note = ''
    where member_id = ${id}`;
  await db`
    update activity set what = replace(what, ${member.name}, 'a former member') where what like ${likeOf(member.name)}`;
}
