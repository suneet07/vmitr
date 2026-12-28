import { sql } from '../../config/database.js';

/* The chapters someone looks after: all of them for an admin, those of the regions they manage, and those they advise */
const mine = me => (me.is_admin ? sql`true` : sql`(c.region_id = any(${me.regions}::uuid[]) or c.id = any(${me.advises}::uuid[]))`);

export const chaptersOf = me => sql`
  select c.id, c.name, c.slug, c.stage, c.starts_on, c.region_id, r.name as region, coalesce(c.region_id = any(${me.regions}::uuid[]), false) as manages
  from chapters c left join regions r on r.id = c.region_id where c.active and ${mine(me)} order by r.name nulls last, c.name`;

/* The numbers behind the health score of each chapter */
export const healthNumbers = ids => sql`
  select c.id,
    (select count(*)::int from members where chapter_id = c.id and status = 'active') as members,
    (select count(*)::int from members where chapter_id = c.id and status <> 'left' and joined_on > india_today() - 182) as gained,
    (select count(*)::int from members where chapter_id = c.id and left_on > india_today() - 182) as lost,
    (select count(*)::int from members where chapter_id = c.id and joined_on <= india_today() - 365 and (left_on is null or left_on > india_today() - 365)) as before,
    (select count(*)::int from members where chapter_id = c.id and joined_on <= india_today() - 365 and status <> 'left') as still,
    (select count(*)::int from referrals where chapter_id = c.id and given_on > india_today() - 91) as referrals,
    (select count(*)::int from meetings where chapter_id = c.id and status = 'submitted' and held_on > india_today() - 91) as meetings,
    (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id
      where v.chapter_id = c.id and v.status in ('attended', 'joined') and w.status = 'submitted' and w.held_on > india_today() - 91) as visitors,
    (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id
      where v.chapter_id = c.id and v.status in ('attended', 'joined') and w.held_on > india_today() - 365) as visitors_year,
    (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id
      where v.chapter_id = c.id and v.status = 'joined' and w.held_on > india_today() - 365) as joined,
    (select count(*)::int from attendance a join meetings w on w.id = a.meeting_id
      where w.chapter_id = c.id and w.status = 'submitted' and w.held_on > india_today() - 91) as marks,
    (select count(*)::int from attendance a join meetings w on w.id = a.meeting_id
      where w.chapter_id = c.id and w.status = 'submitted' and w.held_on > india_today() - 91 and a.mark in ('present', 'late', 'substitute')) as came
  from chapters c where c.id in ${sql(ids)}`;

/* What needs someone's attention: meetings nobody submitted, applications and renewals. Advisers do not get the last two. */
export const waiting = ids => sql`
  select c.id,
    (select count(*)::int from meetings where chapter_id = c.id and status = 'planned' and held_on < india_today()) as late_meetings,
    (select count(*)::int from applications where chapter_id = c.id and status in ('new', 'recommended')) as applications,
    (select count(*)::int from members where chapter_id = c.id and status = 'active' and renews_on < india_today()) as late_renewals
  from chapters c where c.id in ${sql(ids)}`;

export const applications = ids => sql`
  select a.id, a.name, a.company, a.status, (a.created_at at time zone 'Asia/Kolkata')::date as on,
    c.name as chapter, c.slug, k.name as category
  from applications a join chapters c on c.id = a.chapter_id left join categories k on k.id = a.category_id
  where a.chapter_id in ${sql(ids)} order by a.status = 'new' desc, a.created_at desc limit 500`;

export const money = (ids, { from, to }) => sql`
  select c.name, c.slug,
    (select count(*)::int from payments where chapter_id = c.id and status = 'due') as open,
    (select coalesce(sum(total), 0) from payments where chapter_id = c.id and status = 'due') as owed,
    (select coalesce(sum(total), 0) from payments
      where chapter_id = c.id and status = 'paid' and method <> 'test' and paid_on between ${from} and ${to}) as received,
    (select count(*)::int from members where chapter_id = c.id and status = 'active' and renews_on between india_today() and india_today() + 60) as soon,
    (select count(*)::int from members where chapter_id = c.id and status = 'active' and renews_on < india_today()) as late
  from chapters c where c.id in ${sql(ids)} order by c.name`;
