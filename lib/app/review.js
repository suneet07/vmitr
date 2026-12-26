import 'server-only';
import { sql } from './db';
import { addDays } from './format';
import { businessTotals } from './stats';

export const reviewRows = { members: 'Members at the end of the month', joined: 'New members', left: 'Members who left', meetings: 'Meetings held', attendance: 'Attendance, %', referrals: 'Referrals given', won: 'Referrals won', meets: 'One-to-ones', visitors: 'Visitors who came', learning: 'Learning hours', business: 'Business reported, ₹' };

/* A chapter's numbers for one month */
export async function reviewNumbers(chapterId, month) {
  const next = `${addDays(month, 32).slice(0, 8)}01`;
  const within = column => sql`${sql(column)} >= ${month} and ${sql(column)} < ${next}`;
  const [[row], business] = await Promise.all([
    sql`select
      (select count(*) from members where chapter_id = ${chapterId} and joined_on < ${next} and (left_on is null or left_on >= ${next}))::int as members,
      (select count(*) from members where chapter_id = ${chapterId} and ${within('joined_on')})::int as joined,
      (select count(*) from members where chapter_id = ${chapterId} and ${within('left_on')})::int as left,
      (select count(*) from meetings where chapter_id = ${chapterId} and status = 'submitted' and ${within('held_on')})::int as meetings,
      (select round(100.0 * count(*) filter (where a.mark in ('present', 'late', 'substitute')) / nullif(count(*), 0)) from attendance a join meetings m on m.id = a.meeting_id where m.chapter_id = ${chapterId} and m.status = 'submitted' and ${within('m.held_on')})::int as attendance,
      (select count(*) from referrals where chapter_id = ${chapterId} and ${within('given_on')})::int as referrals,
      (select count(*) from referrals where chapter_id = ${chapterId} and stage = 3 and ${within('given_on')})::int as won,
      (select count(*) from one_to_ones where chapter_id = ${chapterId} and ${within('met_on')})::int as meets,
      (select count(*) from visitors v join meetings m on m.id = v.meeting_id where v.chapter_id = ${chapterId} and v.status in ('attended', 'joined') and ${within('m.held_on')})::int as visitors,
      (select coalesce(sum(hours), 0) from learning where chapter_id = ${chapterId} and ${within('learned_on')})::int as learning`,
    businessTotals({ chapter: chapterId }, { from: month, to: addDays(next, -1) }),
  ]);
  return { ...row, business: business.open ? business.total : null };
}
