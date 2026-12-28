import { sql } from '../../config/database.js';

/* Visitors with an email address, by status and by the date of their meeting */
export const visits = (status, from, to) => sql`
  select v.id, v.name, v.email, v.invited_by, c.name as chapter, c.slug, m.held_on, m.start_time, m.venue
  from visitors v join meetings m on m.id = v.meeting_id join chapters c on c.id = v.chapter_id
  where v.status = ${status} and v.email <> '' and m.held_on between ${from} and ${to} and m.status <> 'holiday'`;

export const talks = (from, to) => sql`
  select s.*, p.name, p.email, c.name as chapter, m.held_on
  from speakers s join meetings m on m.id = s.meeting_id join members p on p.id = s.member_id join chapters c on c.id = m.chapter_id
  where s.status <> 'declined' and m.status = 'planned' and m.held_on between ${from} and ${to} and p.status = 'active'`;

export const renewals = (from, to) => sql`
  select id, name, email, renews_on, renews_on - india_today() as days from members
  where status = 'active' and chapter_id is not null and renews_on between ${from} and ${to}`;

export const mentoringPairs = () => sql`
  select g.id, g.mentee_id, 1 + (india_today() - g.started_on) / 7 as week,
    a.id as a, a.name as a_name, a.email as a_email, b.id as b, b.name as b_name, b.email as b_email
  from mentoring g join members a on a.id = g.mentee_id join members b on b.id = g.mentor_id
  where a.status = 'active' and b.status = 'active' and india_today() - g.started_on between 7 and 55`;

/* Members for at least 90 days who gave no feedback in the last 90 */
export const quiet = () => sql`
  select id, name, email from members m
  where status = 'active' and chapter_id is not null and joined_on <= india_today() - 90
    and not exists (select from feedback where member_id = m.id and at > now() - interval '90 days')`;

export const removeOldQuestions = () => sql`delete from helper_questions where at < now() - interval '2 days'`;
