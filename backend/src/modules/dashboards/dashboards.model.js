import { sql } from '../../config/database.js';

/* What a member should do first */
export async function memberTasks(me) {
  const [[waiting], [recent]] = await Promise.all([
    sql`
      select count(*)::int as count, (count(*) filter (where status_at < now() - interval '7 days'))::int as old
      from referrals where receiver_id = ${me.id} and status in ('new', 'no_reply')`,
    sql`
      select count(*)::int as count from one_to_ones
      where (member_id = ${me.id} or other_id = ${me.id}) and met_on > india_today() - 30`,
  ]);
  return { waiting, one_to_ones: recent.count };
}

/* The oldest meeting that was held but not submitted, and the next one with its expected visitors */
export const unsubmitted = async chapterId => (await sql`
  select id, held_on from meetings where chapter_id = ${chapterId} and status = 'planned' and held_on < india_today()
  order by held_on limit 1`)[0];

export const nextMeeting = async chapterId => (await sql`
  select m.*, (select count(*)::int from visitors where meeting_id = m.id and status in ('invited', 'confirmed')) as guests
  from meetings m where chapter_id = ${chapterId} and status = 'planned' and held_on >= india_today() order by held_on limit 1`)[0];

/* Members who missed two of the last four meetings, or added nothing for 30 days after a first month in the chapter */
export const quietMembers = chapterId => sql`
  with last_four as (select id from meetings where chapter_id = ${chapterId} and status = 'submitted' order by held_on desc limit 4)
  select * from (
    select m.id, m.name, m.phone,
      (select count(*)::int from attendance a
        where a.member_id = m.id and a.mark = 'absent' and a.meeting_id in (select id from last_four)) as missed,
      m.joined_on < india_today() - 30
        and not exists (select from referrals where giver_id = m.id and given_on > india_today() - 30)
        and not exists (select from one_to_ones where (member_id = m.id or other_id = m.id) and met_on > india_today() - 30) as idle
    from members m where m.chapter_id = ${chapterId} and m.status = 'active') x
  where missed >= 2 or idle order by missed desc, name limit 12`;

/* The admin's page */
export const chapters = ({ from, to }, only) => sql`
  select c.id, c.name, c.slug, (select count(*)::int from members where chapter_id = c.id and status = 'active') as members,
    (select count(*)::int from referrals where chapter_id = c.id and given_on between ${from} and ${to}) as referrals,
    (select count(*)::int from one_to_ones where chapter_id = c.id and met_on between ${from} and ${to}) as meets,
    (select count(*)::int from visitors v join meetings m on m.id = v.meeting_id
      where v.chapter_id = c.id and v.status in ('attended', 'joined') and m.held_on between ${from} and ${to}) as visitors,
    (select round(100.0 * count(*) filter (where a.mark in ('present', 'late', 'substitute')) / nullif(count(*), 0))::int
      from attendance a join meetings m on m.id = a.meeting_id
      where m.chapter_id = c.id and m.status = 'submitted' and m.held_on between ${from} and ${to}) as attendance
  from chapters c where c.active ${only ? sql`and c.id in ${sql(only)}` : sql``} order by c.name`;

export const renewals = () => sql`
  select m.id, m.name, m.phone, m.renews_on, c.name as chapter from members m left join chapters c on c.id = m.chapter_id
  where m.status = 'active' and m.renews_on <= india_today() + 30 order by m.renews_on limit 50`;

export const people = async () => (await sql`
  select (count(*) filter (where status = 'active'))::int as active,
    (count(*) filter (where status = 'active' and auth_id is null))::int as waiting
  from members`)[0];

/* Applications without a decision, and payments that have not arrived */
export const waiting = async () => (await sql`
  select (select count(*)::int from applications where status in ('new', 'recommended')) as applications,
    (select count(*)::int from payments where status = 'due') as payments`)[0];
