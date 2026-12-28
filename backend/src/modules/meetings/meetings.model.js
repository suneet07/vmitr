import { sql } from '../../config/database.js';

/* Planning */

/* Keeps the next five weekly meetings on the calendar, plus today's if it falls on the meeting day */
export const planComing = chapterId => sql`
  insert into meetings (chapter_id, held_on, start_time, venue)
  select c.id, d::date, c.meeting_time, c.venue
  from chapters c, generate_series(india_today(), india_today() + 34, interval '1 day') d
  where c.id = ${chapterId} and c.active and c.stage <> 'planned' and extract(dow from d) = c.meeting_day
  on conflict do nothing`;

/* After a chapter's day, time or venue changes: untouched coming meetings are planned again, the rest get the new time and venue */
export async function planAgain(chapterId, db) {
  await db`
    delete from meetings m where chapter_id = ${chapterId} and status = 'planned' and held_on > india_today()
      and extract(dow from held_on) <> (select meeting_day from chapters where id = ${chapterId})
      and not exists (select from visitors where meeting_id = m.id) and not exists (select from attendance where meeting_id = m.id)`;
  await db`
    update meetings m set start_time = c.meeting_time, venue = c.venue from chapters c
    where c.id = m.chapter_id and c.id = ${chapterId} and m.status = 'planned' and m.held_on > india_today()`;
}

/* Finding */

export const coming = (chapterId, limit = 10) => sql`
  select id, held_on, start_time, venue from meetings
  where chapter_id = ${chapterId} and status = 'planned' and held_on >= india_today() order by held_on limit ${limit}`;

export const findComing = async (id, chapterId) => (await sql`
  select * from meetings where id = ${id} and chapter_id = ${chapterId} and status = 'planned' and held_on >= india_today()`)[0];

export const findPlanned = async (id, chapterId) => (await sql`
  select * from meetings where id = ${id} and chapter_id = ${chapterId} and status = 'planned'`)[0];

export const lastPlanned = (chapterId, limit) => sql`
  select id, held_on from meetings where chapter_id = ${chapterId} and status = 'planned' order by held_on desc limit ${limit}`;

export const find = async (id, chapterId) => (await sql`
  select m.*, s.name as submitter from meetings m left join members s on s.id = m.submitted_by
  where m.id = ${id} and m.chapter_id = ${chapterId}`)[0];

export const lock = async (id, chapterId, db) =>
  (await db`select * from meetings where id = ${id} and chapter_id = ${chapterId} for update`)[0];

export const listForLeaders = chapterId => sql`
  select m.*, (select count(*)::int from visitors where meeting_id = m.id and status <> 'missed') as guests,
    (select count(*)::int from attendance where meeting_id = m.id) as marked,
    (select count(*)::int from attendance where meeting_id = m.id and mark in ('present', 'late', 'substitute')) as came
  from meetings m where chapter_id = ${chapterId} order by held_on desc limit 60`;

/* One member's view: what is coming with their substitute, and how they were marked before */
export const comingFor = me => sql`
  select m.id, m.held_on, m.start_time, m.venue, m.status, a.mark, a.substitute_name, c.map_link
  from meetings m join chapters c on c.id = m.chapter_id left join attendance a on a.meeting_id = m.id and a.member_id = ${me.id}
  where m.chapter_id = ${me.chapter_id} and m.held_on >= india_today() and m.status <> 'submitted' order by m.held_on limit 5`;

export const pastFor = me => sql`
  select m.id, m.held_on, a.mark from meetings m left join attendance a on a.meeting_id = m.id and a.member_id = ${me.id}
  where m.chapter_id = ${me.chapter_id} and m.status = 'submitted' order by m.held_on desc limit 26`;

/* Attendance */

/* A locked meeting lists the people it recorded, an open one the members of today */
export const roster = meeting => (meeting.status === 'planned'
  ? sql`
    select m.id, m.name, k.name as category, a.mark, a.substitute_name
    from members m left join categories k on k.id = m.category_id left join attendance a on a.member_id = m.id and a.meeting_id = ${meeting.id}
    where m.chapter_id = ${meeting.chapter_id} and m.status = 'active' order by m.name`
  : sql`
    select m.id, m.name, k.name as category, a.mark, a.substitute_name
    from attendance a join members m on m.id = a.member_id left join categories k on k.id = m.category_id
    where a.meeting_id = ${meeting.id} order by m.name`);

export const activeMembers = (chapterId, db) =>
  db`select id, name from members where chapter_id = ${chapterId} and status = 'active'`;

export const saveAttendance = (rows, db) => db`
  insert into attendance ${db(rows)}
  on conflict (meeting_id, member_id) do update set mark = excluded.mark, substitute_name = excluded.substitute_name`;

export const clearAttendance = (meetingId, db) => db`delete from attendance where meeting_id = ${meetingId}`;

export const saveSubstitute = (meetingId, memberId, values) => sql`
  insert into attendance ${sql({ ...values, meeting_id: meetingId, member_id: memberId })}
  on conflict (meeting_id, member_id) do update set ${sql(values)}`;

export const removeSubstitute = (meetingId, memberId) => sql`
  delete from attendance where meeting_id = ${meetingId} and member_id = ${memberId} and mark = 'substitute'`;

/* Submitting and unlocking */

export const update = (id, values, db) => db`update meetings set ${db(values)} where id = ${id}`;

export const hasBookedVisitors = async (id, db) => (await db`
  select from visitors where meeting_id = ${id} and status in ('invited', 'confirmed') limit 1`).length > 0;

export const hasEarlierDraft = async (meeting, db) => (await db`
  select from meetings where chapter_id = ${meeting.chapter_id} and held_on < ${meeting.held_on} and status = 'planned'
    and exists (select from attendance where meeting_id = meetings.id) limit 1`).length > 0;

export const hasLaterSubmitted = async (meeting, db) => (await db`
  select from meetings where chapter_id = ${meeting.chapter_id} and status = 'submitted' and held_on > ${meeting.held_on} limit 1`).length > 0;

/* Each kind of entry with the column that holds its date */
const entries = [['referrals', 'given_on'], ['business', 'received_on'], ['one_to_ones', 'met_on'], ['learning', 'learned_on']];

/* A submitted meeting closes the chapter's entries up to its date that no earlier meeting has closed */
export async function closeEntries(meeting, db) {
  for (const [table, on] of entries) {
    await db`
      update ${db(table)} set meeting_id = ${meeting.id}
      where chapter_id = ${meeting.chapter_id} and meeting_id is null and ${db(on)} <= ${meeting.held_on}`;
  }
}

export async function openEntries(meeting, db) {
  for (const [table] of entries) await db`update ${db(table)} set meeting_id = null where meeting_id = ${meeting.id}`;
}

export const markVisitorsMissed = (id, db) => db`
  update visitors set status = 'missed' where meeting_id = ${id} and status in ('invited', 'confirmed')`;

/* How much each member entered this week. An open meeting counts what submitting it would close. */
export function entriesByMember(meeting) {
  const week = on => (meeting.status === 'submitted'
    ? sql`meeting_id = ${meeting.id}`
    : sql`chapter_id = ${meeting.chapter_id} and meeting_id is null and ${sql(on)} <= ${meeting.held_on}`);
  return sql`
    select m.id, m.name, sum(x.referrals)::int as referrals, sum(x.business)::int as business, sum(x.meets)::int as meets from (
      select giver_id as member_id, count(*) as referrals, 0 as business, 0 as meets from referrals where ${week('given_on')} group by giver_id
      union all select member_id, 0, count(*), 0 from business where ${week('received_on')} group by member_id
      union all select member_id, 0, 0, count(*) from one_to_ones where ${week('met_on')} group by member_id
    ) x join members m on m.id = x.member_id group by m.id order by m.name`;
}

/* The summary email. Business amounts stay out. */
export const numbers = async id => (await sql`
  select
    (select count(*) from attendance where meeting_id = ${id} and mark in ('present', 'late', 'substitute'))::int as came,
    (select count(*) from attendance where meeting_id = ${id})::int as members,
    (select count(*) from referrals where meeting_id = ${id})::int as referrals,
    (select count(*) from one_to_ones where meeting_id = ${id})::int as meets,
    (select count(*) from visitors where meeting_id = ${id} and status in ('attended', 'joined'))::int as visitors`)[0];

export const withoutSummary = meeting => sql`
  select id, name, email from members where chapter_id = ${meeting.chapter_id} and status = 'active'
    and not exists (select from emails where once = 'summary:' || ${meeting.id}::text || ':' || members.id::text)`;

/* The presenter's slides */

export const guestsToPresent = id => sql`
  select v.name, v.company, v.business_type, m.name as host from visitors v left join members m on m.id = v.invited_by
  where v.meeting_id = ${id} and v.status <> 'missed' order by v.name`;

/* A weekly ask older than two weeks is left out */
export const membersToPresent = chapterId => sql`
  select m.name, m.company, m.photo_id, m.ideal_referral, k.name as category,
    case when m.weekly_ask_on > india_today() - 14 then m.weekly_ask end as ask
  from members m left join categories k on k.id = m.category_id
  where m.chapter_id = ${chapterId} and m.status = 'active' order by m.name`;

export const yearNumbers = async (chapterId, start) => (await sql`
  select
    (select count(*) from referrals where chapter_id = ${chapterId} and given_on >= ${start})::int as referrals,
    (select count(*) from one_to_ones where chapter_id = ${chapterId} and met_on >= ${start})::int as meets,
    (select count(*) from visitors v join meetings w on w.id = v.meeting_id
      where v.chapter_id = ${chapterId} and v.status in ('attended', 'joined') and w.held_on >= ${start})::int as visitors`)[0];

export const weekNumbers = async (chapterId, date) => (await sql`
  select
    (select count(*) from referrals where chapter_id = ${chapterId} and given_on > ${date}::date - 7 and given_on <= ${date})::int as referrals,
    (select count(*) from one_to_ones where chapter_id = ${chapterId} and met_on > ${date}::date - 7 and met_on <= ${date})::int as meets`)[0];
