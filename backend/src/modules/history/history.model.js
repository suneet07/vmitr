import { sql } from '../../config/database.js';

/* One member's own activity, week by week. A week runs from Monday to Sunday. */
export const weekByWeek = (memberId, weeks) => sql`
  with w as (select (date_trunc('week', india_today()) - n * interval '7 days')::date as start from generate_series(0, ${weeks - 1}) n)
  select w.start,
    (select a.mark from attendance a join meetings m on m.id = a.meeting_id
      where a.member_id = ${memberId} and m.status = 'submitted' and m.held_on between w.start and w.start + 6 limit 1) as mark,
    (select count(*)::int from referrals where giver_id = ${memberId} and given_on between w.start and w.start + 6) as given,
    (select count(*)::int from referrals where receiver_id = ${memberId} and given_on between w.start and w.start + 6) as received,
    (select count(*)::int from one_to_ones
      where (member_id = ${memberId} or other_id = ${memberId}) and met_on between w.start and w.start + 6) as meets,
    (select count(*)::int from visitors v join meetings m on m.id = v.meeting_id
      where v.invited_by = ${memberId} and v.status in ('attended', 'joined') and m.held_on between w.start and w.start + 6) as visitors,
    (select coalesce(sum(hours), 0)::int from learning where member_id = ${memberId} and learned_on between w.start and w.start + 6) as learning,
    (select coalesce(sum(amount), 0)::bigint from business
      where member_id = ${memberId} and received_on between w.start and w.start + 6) as business
  from w order by w.start desc`;
