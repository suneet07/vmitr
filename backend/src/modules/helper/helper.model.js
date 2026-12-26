import { sql } from '../../config/database.js';

/* Referrals waiting for a first call, members not met lately, and visitors invited */
export const facts = async me => (await sql`
  select
    (select count(*) from referrals where receiver_id = ${me.id} and status in ('new', 'no_reply'))::int as waiting,
    (select count(*) from referrals
      where receiver_id = ${me.id} and status in ('new', 'no_reply') and status_at < now() - interval '7 days')::int as old,
    (select count(*) from members m
      where m.chapter_id = ${me.chapter_id} and m.status = 'active' and m.id <> ${me.id} and not exists (
        select from one_to_ones where met_on > india_today() - 182
          and ((member_id = ${me.id} and other_id = m.id) or (other_id = ${me.id} and member_id = m.id))))::int as unmet,
    (select count(*) from visitors v join meetings w on w.id = v.meeting_id
      where v.invited_by = ${me.id} and w.held_on > india_today() - 90)::int as invited`)[0];

export const askedToday = async memberId => (await sql`
  select count(*)::int as count from helper_questions where member_id = ${memberId} and at > now() - interval '1 day'`)[0].count;

export const countQuestion = memberId => sql`insert into helper_questions (member_id) values (${memberId})`;
