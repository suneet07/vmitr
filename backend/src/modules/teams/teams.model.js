import { sql } from '../../config/database.js';

/* Everyone with a job, and whether they finished the courses that prepare for it */
export const holders = ids => sql`
  select m.chapter_id, j.job, m.id, m.name, m.phone, m.photo_id,
    (select count(*)::int from courses c where c.active and c.job = j.job and exists (select from lessons where course_id = c.id)) as courses,
    (select count(*)::int from courses c where c.active and c.job = j.job and exists (select from lessons where course_id = c.id)
      and not exists (select from lessons l where l.course_id = c.id
        and not exists (select from lessons_done where lesson_id = l.id and member_id = m.id))) as finished
  from jobs j join members m on m.id = j.member_id
  where m.chapter_id in ${sql(ids)} and m.status = 'active' order by m.name`;

export const add = async (memberId, job, db) => (await db`
  insert into jobs ${db({ member_id: memberId, job })} on conflict do nothing returning job`)[0];
export const remove = async (memberId, job, chapterId, db) => (await db`
  delete from jobs j using members m
  where m.id = j.member_id and j.member_id = ${memberId} and j.job = ${job} and m.chapter_id = ${chapterId} returning m.name`)[0];
