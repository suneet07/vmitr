import { sql } from '../../config/database.js';

export const invitedBy = memberId => sql`
  select v.id, v.name, v.company, v.status, m.held_on from visitors v join meetings m on m.id = v.meeting_id
  where v.invited_by = ${memberId} order by m.held_on desc, v.name limit 200`;

export const ofMeeting = meetingId => sql`
  select v.*, m.name as host from visitors v left join members m on m.id = v.invited_by
  where v.meeting_id = ${meetingId} order by v.name`;

export const ofChapter = (chapterId, status) => sql`
  select v.*, w.held_on, w.start_time, w.venue, m.name as host
  from visitors v join meetings w on w.id = v.meeting_id left join members m on m.id = v.invited_by
  where v.chapter_id = ${chapterId} ${status ? sql`and v.status = ${status}` : sql``} order by w.held_on desc, v.name limit 300`;

export const countByStatus = chapterId => sql`
  select status, count(*)::int as count from visitors where chapter_id = ${chapterId} group by status`;

/* The meetings someone with this phone number came to, or was booked for */
export const visitsOf = (chapterId, phone) => sql`
  select w.held_on, v.status from visitors v join meetings w on w.id = v.meeting_id
  where v.chapter_id = ${chapterId} and v.phone = ${phone} order by w.held_on`;

/* Returns nothing when the phone number is already on the list for that meeting */
export const insert = async values =>
  (await sql`insert into visitors ${sql(values)} on conflict do nothing returning id`)[0];

export const move = async (id, chapterId, status) => (await sql`
  update visitors set status = ${status} where id = ${id} and chapter_id = ${chapterId} returning name`)[0];

export const bookedInLastHour = async chapterId => (await sql`
  select count(*)::int as count from visitors where chapter_id = ${chapterId} and created_at > now() - interval '1 hour'`)[0].count;

export const findByPhone = async (meetingId, phone, db) =>
  (await db`select id from visitors where meeting_id = ${meetingId} and phone = ${phone}`)[0];

/* A personal invitation becomes this booking */
export const acceptInvitation = async (id, chapterId, values, db) => (await db`
  update visitors set ${db(values)} where id = ${id} and chapter_id = ${chapterId} and status = 'invited' returning id`)[0];

export const book = (values, db) => db`
  insert into visitors ${db(values)}
  on conflict (meeting_id, phone) do update set status = 'confirmed', consent_at = now() where visitors.status = 'invited'`;

export const markJoined = (chapterId, phone, db) => db`
  update visitors set status = 'joined' where chapter_id = ${chapterId} and phone = ${phone} and status = 'attended'`;
