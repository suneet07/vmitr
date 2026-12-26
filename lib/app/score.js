import 'server-only';
import { sql } from './db';
import { settings } from './settings';

/* The parts of the participation score. The points and targets are set by an admin. */
export const scoreParts = {
  attendance: { label: 'Attendance', unit: '% of meetings' },
  referrals: { label: 'Referrals given', unit: 'referrals' },
  meets: { label: 'One-to-ones', unit: 'one-to-ones' },
  visitors: { label: 'Visitors who came', unit: 'visitors' },
  learning: { label: 'Learning', unit: 'hours' },
};

/* Everyone's score over the last six months. Newer members are measured on the time since they joined. */
export async function scores({ chapter, member }) {
  const { points } = await settings();
  const rows = await sql`
    with range as (select india_today() - 182 as start)
    select m.id, m.name, m.phone, m.photo_id, k.name as category, greatest(30, least(182, india_today() - m.joined_on)) / 182.0 as share,
      (select round(100.0 * count(*) filter (where a.mark in ('present', 'late', 'substitute')) / nullif(count(*) filter (where a.mark <> 'medical'), 0)) from attendance a join meetings w on w.id = a.meeting_id where a.member_id = m.id and w.status = 'submitted' and w.held_on > range.start)::int as attendance,
      (select count(*) from referrals where giver_id = m.id and given_on > range.start)::int as referrals,
      (select count(*) from one_to_ones where (member_id = m.id or other_id = m.id) and met_on > range.start)::int as meets,
      (select count(*) from visitors v join meetings w on w.id = v.meeting_id where v.invited_by = m.id and v.status in ('attended', 'joined') and w.held_on > range.start)::int as visitors,
      (select coalesce(sum(hours), 0) from learning where member_id = m.id and learned_on > range.start)::int as learning
    from range, members m left join categories k on k.id = m.category_id
    where ${member ? sql`m.id = ${member}` : sql`m.chapter_id = ${chapter} and m.status = 'active'`} order by m.name`;
  return rows.map(row => {
    const parts = Object.keys(scoreParts).map(key => {
      const [worth, full] = points[key];
      const target = key === 'attendance' ? full : Math.max(1, Math.round(full * row.share));
      return { key, ...scoreParts[key], worth, target, value: row[key] ?? 0, got: Math.round(worth * Math.min(1, (row[key] ?? 0) / target)) };
    });
    return { ...row, parts, score: parts.reduce((sum, part) => sum + part.got, 0) };
  });
}

/* The one thing that would add the most points */
export const bestStep = row => row.parts.toSorted((a, b) => (b.worth - b.got) - (a.worth - a.got))[0];
