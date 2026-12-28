import { sql } from '../../config/database.js';

/* Members whose renewal is due within 90 days, or late, with the chapter's answer to it */
export const ofChapter = chapterId => sql`
  select m.id, m.name, m.company, m.phone, m.photo_id, m.renews_on, m.renews_on - india_today() as days,
    r.answer, r.note, by.name as answered_by,
    (select count(*)::int from attendance a join meetings w on w.id = a.meeting_id
      where a.member_id = m.id and a.mark = 'absent' and w.status = 'submitted' and w.held_on > india_today() - 365) as absences
  from members m left join renewal_reviews r on r.member_id = m.id and r.renews_on = m.renews_on
  left join members by on by.id = r.answered_by
  where m.chapter_id = ${chapterId} and m.status = 'active' and m.renews_on <= india_today() + 90 order by m.renews_on, m.name`;

export const find = async (memberId, renewsOn) => (await sql`
  select answer from renewal_reviews where member_id = ${memberId} and renews_on = ${renewsOn}`)[0];

export const save = async (chapterId, memberId, values) => (await sql`
  insert into renewal_reviews (member_id, renews_on, answer, note, answered_by)
  select id, renews_on, ${values.answer}, ${values.note}, ${values.answered_by}::uuid from members
  where id = ${memberId} and chapter_id = ${chapterId} and status = 'active' and renews_on is not null
  on conflict (member_id, renews_on) do update
    set answer = excluded.answer, note = excluded.note, answered_by = excluded.answered_by, answered_at = now()
  returning (select name from members where id = ${memberId}) as name`)[0];
