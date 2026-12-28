import { sql } from '../../config/database.js';

/* Goals with the result so far. Those that ended over a month ago are left out. */
const withResults = where => sql`
  select g.*, m.name, case g.kind
    when 'referrals' then (
      select count(*) from referrals
      where chapter_id = g.chapter_id and (g.member_id is null or giver_id = g.member_id) and given_on between g.from_on and g.to_on)
    when 'meets' then (
      select count(*) from one_to_ones
      where (case when g.member_id is null then chapter_id = g.chapter_id else member_id = g.member_id or other_id = g.member_id end)
        and met_on between g.from_on and g.to_on)
    when 'visitors' then (
      select count(*) from visitors v join meetings w on w.id = v.meeting_id
      where v.chapter_id = g.chapter_id and (g.member_id is null or v.invited_by = g.member_id)
        and v.status in ('attended', 'joined') and w.held_on between g.from_on and g.to_on)
    else (
      select coalesce(sum(hours), 0) from learning
      where chapter_id = g.chapter_id and (g.member_id is null or member_id = g.member_id) and learned_on between g.from_on and g.to_on)
    end::int as done
  from goals g left join members m on m.id = g.member_id
  where g.to_on > india_today() - 31 and ${where}
  order by g.member_id is not null, g.to_on, m.name`;

export const ofChapter = chapterId => withResults(sql`g.chapter_id = ${chapterId}`);

/* A member's own goals and the chapter's, once they have started */
export const forMember = (chapterId, memberId) => withResults(sql`
  g.chapter_id = ${chapterId} and (g.member_id = ${memberId} or g.member_id is null) and g.from_on <= india_today()`);

export const insert = rows => sql`insert into goals ${sql(rows)}`;
export const remove = (id, chapterId) => sql`delete from goals where id = ${id} and chapter_id = ${chapterId}`;
