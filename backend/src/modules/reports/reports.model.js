import { sql } from '../../config/database.js';

export const attendance = (chapterId, { from, to }) => sql`
  select m.name, count(*)::int as total,
    (count(*) filter (where a.mark = 'present'))::int as present, (count(*) filter (where a.mark = 'late'))::int as late,
    (count(*) filter (where a.mark = 'substitute'))::int as substitute, (count(*) filter (where a.mark = 'medical'))::int as medical,
    (count(*) filter (where a.mark = 'absent'))::int as absent
  from attendance a join meetings w on w.id = a.meeting_id join members m on m.id = a.member_id
  where w.chapter_id = ${chapterId} and w.status = 'submitted' and w.held_on between ${from} and ${to} group by m.id order by m.name`;

export const activity = (chapterId, { from, to }) => sql`
  select m.name,
    (select count(*)::int from referrals where giver_id = m.id and given_on between ${from} and ${to}) as given,
    (select count(*)::int from referrals where giver_id = m.id and status = 'won' and given_on between ${from} and ${to}) as won,
    (select count(*)::int from referrals where receiver_id = m.id and given_on between ${from} and ${to}) as received,
    (select count(*)::int from one_to_ones where (member_id = m.id or other_id = m.id) and met_on between ${from} and ${to}) as meets,
    (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id
      where v.invited_by = m.id and v.status in ('attended', 'joined') and w.held_on between ${from} and ${to}) as visitors
  from members m where m.chapter_id = ${chapterId} and m.status = 'active' order by m.name`;

export const visitors = (chapterId, { from, to }) => sql`
  select v.*, w.held_on, m.name as host from visitors v join meetings w on w.id = v.meeting_id left join members m on m.id = v.invited_by
  where v.chapter_id = ${chapterId} and w.held_on between ${from} and ${to} order by w.held_on desc, v.name`;

export const members = chapterId => sql`
  select m.*, k.name as category from members m left join categories k on k.id = m.category_id
  where m.chapter_id = ${chapterId} and m.status <> 'left' order by m.name`;

/* Everyone in the chapter now, with how often they did something in these dates */
const eachMember = (chapterId, columns) => sql`
  select m.name, ${columns} from members m where m.chapter_id = ${chapterId} and m.status = 'active' order by m.name`;

export const oneToOnes = (chapterId, { from, to }) => sql`
  select o.met_on, a.name as one, b.name as other, o.place from one_to_ones o
  join members a on a.id = o.member_id join members b on b.id = o.other_id
  where o.chapter_id = ${chapterId} and o.met_on between ${from} and ${to} order by o.met_on desc limit 2000`;

/* Pairs who have not met one to one in these dates */
export const notMet = (chapterId, { from, to }) => sql`
  select a.name as one, string_agg(b.name, ', ' order by b.name) as others, count(*)::int as count
  from members a join members b on b.chapter_id = a.chapter_id and b.id <> a.id and b.status = 'active'
  where a.chapter_id = ${chapterId} and a.status = 'active' and not exists (
    select from one_to_ones where met_on between ${from} and ${to}
      and ((member_id = a.id and other_id = b.id) or (member_id = b.id and other_id = a.id)))
  group by a.id order by a.name`;

/* Without the customers, who are only between giver and receiver */
export const referrals = (chapterId, { from, to }) => sql`
  select r.given_on, g.name as giver, t.name as receiver, r.own_need, r.heat, r.status from referrals r
  join members g on g.id = r.giver_id join members t on t.id = r.receiver_id
  where r.chapter_id = ${chapterId} and r.given_on between ${from} and ${to} order by r.given_on desc limit 2000`;

export const learning = (chapterId, { from, to }) => eachMember(chapterId, sql`
  (select coalesce(sum(hours), 0)::int from learning where member_id = m.id and learned_on between ${from} and ${to}) as hours,
  (select count(*)::int from learning where member_id = m.id and kind = 'course' and learned_on between ${from} and ${to}) as courses,
  (select count(*)::int from learning where member_id = m.id and kind = 'event' and learned_on between ${from} and ${to}) as events,
  (select max(learned_on) from learning where member_id = m.id) as last`);

export const training = chapterId => sql`
  select m.name, c.title, g.due_on, not exists (
    select from lessons l where l.course_id = c.id and not exists (select from lessons_done where lesson_id = l.id and member_id = m.id)) as finished
  from course_assignments g join members m on m.id = g.member_id join courses c on c.id = g.course_id
  where m.chapter_id = ${chapterId} and m.status = 'active' order by g.due_on, m.name`;

export const speakers = (chapterId, { from, to }) => sql`
  select w.held_on, m.name, s.topic, s.status, w.learning_topic from meetings w
  left join speakers s on s.meeting_id = w.id left join members m on m.id = s.member_id
  where w.chapter_id = ${chapterId} and w.held_on between ${from} and ${to} and w.status <> 'holiday'
    and (s.member_id is not null or w.learning_topic <> '') order by w.held_on desc`;

export const sponsors = (chapterId, { from, to }) => sql`
  select s.name as sponsor, m.name, k.name as category, m.joined_on, m.status
  from members m join members s on s.id = m.sponsor_id left join categories k on k.id = m.category_id
  where m.chapter_id = ${chapterId} and m.joined_on between ${from} and ${to} order by s.name, m.joined_on desc`;

export const length = chapterId => sql`
  select name, joined_on, renews_on, extract(year from age(india_today(), joined_on))::int as years,
    extract(month from age(india_today(), joined_on))::int as months
  from members where chapter_id = ${chapterId} and status <> 'left' order by joined_on`;

export const testimonials = (chapterId, { from, to }) => eachMember(chapterId, sql`
  (select count(*)::int from testimonials where from_id = m.id and text <> '' and created_at::date between ${from} and ${to}) as written,
  (select count(*)::int from testimonials where to_id = m.id and text <> '' and created_at::date between ${from} and ${to}) as received`);

export const changes = (chapterId, { from, to }) => sql`
  select "on", name, company, what from (
    select joined_on as "on", name, company, 'Joined' as what from members where chapter_id = ${chapterId} and joined_on between ${from} and ${to}
    union all
    select left_on, name, company, 'Left' from members where chapter_id = ${chapterId} and left_on between ${from} and ${to}) x
  order by "on" desc, name`;

export const substitutes = (chapterId, { from, to }) => sql`
  select w.held_on, m.name, a.substitute_name, a.substitute_phone from attendance a
  join meetings w on w.id = a.meeting_id join members m on m.id = a.member_id
  where w.chapter_id = ${chapterId} and a.mark = 'substitute' and w.held_on between ${from} and ${to} order by w.held_on desc, m.name`;

export const meetings = (chapterId, { from, to }) => sql`
  select w.held_on, w.status,
    (select count(*)::int from attendance where meeting_id = w.id and mark in ('present', 'late', 'substitute')) as came,
    (select count(*)::int from attendance where meeting_id = w.id) as marks,
    (select count(*)::int from visitors where meeting_id = w.id and status in ('attended', 'joined')) as visitors,
    (select count(*)::int from referrals where meeting_id = w.id) as referrals,
    (select count(*)::int from one_to_ones where meeting_id = w.id) as meets
  from meetings w where w.chapter_id = ${chapterId} and w.held_on between ${from} and ${to} and w.held_on <= india_today() order by w.held_on desc`;
