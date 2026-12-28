import { sql } from '../../config/database.js';

/* What each member did in the last six months. `share` is the part of that time they were a member. */
const results = where => sql`
  with range as (select india_today() - 182 as start)
  select m.id, m.name, m.phone, m.photo_id, k.name as category,
    greatest(30, least(182, india_today() - m.joined_on)) / 182.0 as share,
    (select round(100.0 * count(*) filter (where a.mark in ('present', 'late', 'substitute')) / nullif(count(*) filter (where a.mark <> 'medical'), 0))
      from attendance a join meetings w on w.id = a.meeting_id
      where a.member_id = m.id and w.status = 'submitted' and w.held_on > range.start)::int as attendance,
    (select count(*) from referrals where giver_id = m.id and given_on > range.start)::int as referrals,
    (select count(*) from one_to_ones where (member_id = m.id or other_id = m.id) and met_on > range.start)::int as meets,
    (select count(*) from visitors v join meetings w on w.id = v.meeting_id
      where v.invited_by = m.id and v.status in ('attended', 'joined') and w.held_on > range.start)::int as visitors,
    (select coalesce(sum(hours), 0) from learning where member_id = m.id and learned_on > range.start)::int as learning,
    (select count(*) from members where sponsor_id = m.id and joined_on > range.start)::int as sponsors,
    (select count(*) from business where giver_id = m.id and received_on > range.start)::int as business
  from range, members m left join categories k on k.id = m.category_id
  where ${where} order by m.name`;

export const ofMember = memberId => results(sql`m.id = ${memberId}`);
export const ofChapter = chapterId => results(sql`m.chapter_id = ${chapterId} and m.status = 'active'`);
