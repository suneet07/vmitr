import { sql } from '../../config/database.js';

export const unfinishedFor = memberId => sql`
  select g.*, a.name as mentee, b.name as mentor
  from mentoring g join members a on a.id = g.mentee_id join members b on b.id = g.mentor_id
  where (g.mentee_id = ${memberId} or g.mentor_id = ${memberId}) and cardinality(g.done) < 8 order by g.started_on`;

export const ofChapter = chapterId => sql`
  select g.*, a.name as mentee, b.name as mentor, least(8, 1 + (india_today() - g.started_on) / 7) as week
  from mentoring g join members a on a.id = g.mentee_id join members b on b.id = g.mentor_id
  where g.chapter_id = ${chapterId} and a.status = 'active' order by g.started_on desc`;

export const people = chapterId => sql`
  select m.id, m.name, m.joined_on > india_today() - 120 as fresh, exists (select from mentoring where mentee_id = m.id) as paired
  from members m where m.chapter_id = ${chapterId} and m.status = 'active' order by m.joined_on desc, m.name`;

export const save = (chapterId, menteeId, mentorId) => sql`
  insert into mentoring ${sql({ chapter_id: chapterId, mentee_id: menteeId, mentor_id: mentorId })}
  on conflict (mentee_id) do update set mentor_id = excluded.mentor_id`;

export const tick = (id, memberId, done) => sql`
  update mentoring set done = ${done} where id = ${id} and (mentor_id = ${memberId} or mentee_id = ${memberId})`;

export const remove = (id, chapterId) => sql`delete from mentoring where id = ${id} and chapter_id = ${chapterId}`;
