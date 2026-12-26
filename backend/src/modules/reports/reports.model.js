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
