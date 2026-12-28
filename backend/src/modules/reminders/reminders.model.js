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

/* Payments that have been open for some days, with where their owner can pay */
export const openPayments = () => sql`
  select p.id, p.kind, p.label, p.total, coalesce(m.name, a.name) as name, coalesce(m.email, a.email) as email, a.track_code,
    india_today() - (p.created_at at time zone 'Asia/Kolkata')::date as days
  from payments p left join members m on m.id = p.member_id left join applications a on a.id = p.application_id
  where p.status = 'due' and p.created_at < now() - interval '3 days' and (m.id is null or m.status = 'active')
    and (p.application_id is null or a.status = 'approved')`;

/* Referrals without a first call for a week */
export const waitingReferrals = () => sql`
  select r.id, r.contact_name, m.name, m.email, g.name as from from referrals r
  join members m on m.id = r.receiver_id join members g on g.id = r.giver_id
  where r.status = 'new' and m.status = 'active' and r.given_on between india_today() - 21 and india_today() - 7`;

export const absences = (from, to) => sql`
  select w.id as meeting, w.held_on, m.id, m.name, m.email, c.name as chapter
  from attendance a join meetings w on w.id = a.meeting_id join members m on m.id = a.member_id join chapters c on c.id = w.chapter_id
  where a.mark = 'absent' and w.status = 'submitted' and m.status = 'active' and w.held_on between ${from} and ${to}`;

export const dueCourses = (from, to) => sql`
  select g.id, g.course_id, g.due_on, c.title, m.name, m.email
  from course_assignments g join courses c on c.id = g.course_id join members m on m.id = g.member_id
  where g.due_on between ${from} and ${to} and c.active and m.status = 'active' and exists (
    select from lessons l where l.course_id = c.id and not exists (select from lessons_done where lesson_id = l.id and member_id = m.id))`;

/* Chapters with renewals that no leader has answered yet, and who those members are */
export const uncheckedRenewals = () => sql`
  select c.id, c.name, c.slug, string_agg(m.name, ', ' order by m.renews_on) as members
  from members m join chapters c on c.id = m.chapter_id
  where m.status = 'active' and m.renews_on between india_today() and india_today() + 60
    and not exists (select from renewal_reviews where member_id = m.id and renews_on = m.renews_on)
  group by c.id`;

export const anniversaries = () => sql`
  select m.id, m.name, m.email, c.name as chapter, extract(year from age(india_today(), m.joined_on))::int as years
  from members m join chapters c on c.id = m.chapter_id
  where m.status = 'active' and to_char(m.joined_on, 'MMDD') = to_char(india_today(), 'MMDD') and m.joined_on < india_today() - 300`;

export const removeOldQuestions = () => sql`delete from helper_questions where at < now() - interval '2 days'`;
