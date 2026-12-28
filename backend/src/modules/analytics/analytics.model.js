import { sql } from '../../config/database.js';

/* The last twelve months. Test payments are not counted as money. */
export const months = () => sql`
  with m as (
    select generate_series(date_trunc('month', india_today()) - interval '11 months', date_trunc('month', india_today()), interval '1 month')::date as start)
  select start,
    (select count(*)::int from members where chapter_id is not null and joined_on >= start and joined_on < start + interval '1 month') as joined,
    (select count(*)::int from members where chapter_id is not null and left_on >= start and left_on < start + interval '1 month') as left,
    (select coalesce(sum(total), 0)::int from payments
      where status = 'paid' and method <> 'test' and paid_on >= start and paid_on < start + interval '1 month') as money
  from m order by start`;

/* Members who stayed: of the members a year ago, how many are still here */
export const chapters = () => sql`
  select c.name, (select count(*)::int from members where chapter_id = c.id and status <> 'left') as members,
    (select count(*)::int from members
      where chapter_id = c.id and joined_on <= india_today() - 365 and (left_on is null or left_on > india_today() - 365)) as before,
    (select count(*)::int from members where chapter_id = c.id and joined_on <= india_today() - 365 and status <> 'left') as still,
    (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id
      where v.chapter_id = c.id and v.status in ('attended', 'joined') and w.held_on > india_today() - 365) as visitors,
    (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id
      where v.chapter_id = c.id and v.status = 'joined' and w.held_on > india_today() - 365) as joined
  from chapters c where c.active order by c.name`;

export const testPayments = async () => (await sql`
  select count(*)::int as count from payments where status = 'paid' and method = 'test'`)[0].count;
