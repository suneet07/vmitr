import { sql } from '../../config/database.js';

/* Courses for one member. Those that prepare for their own job come first. */
export const forMember = me => sql`
  select c.*, g.due_on, count(l.id)::int as lessons, count(d.lesson_id)::int as done
  from courses c left join lessons l on l.course_id = c.id left join course_assignments g on g.course_id = c.id and g.member_id = ${me.id}
  left join lessons_done d on d.lesson_id = l.id and d.member_id = ${me.id}
  where c.active group by c.id, g.due_on having count(l.id) > 0
  order by (g.due_on is not null and count(d.lesson_id) < count(l.id)) desc, (c.job = any(${me.jobs})) desc nulls last, c.job nulls first, c.title`;

export const findActive = async id => (await sql`select * from courses where id = ${id} and active`)[0];

export const lessonsFor = (courseId, memberId) => sql`
  select l.*, d.at as done from lessons l left join lessons_done d on d.lesson_id = l.id and d.member_id = ${memberId}
  where l.course_id = ${courseId} order by l.position`;

export const courseOfLesson = async lessonId => (await sql`
  select c.* from lessons l join courses c on c.id = l.course_id where l.id = ${lessonId} and c.active`)[0];

export const markDone = (lessonId, memberId) => sql`
  insert into lessons_done ${sql({ lesson_id: lessonId, member_id: memberId })} on conflict do nothing`;
export const unmarkDone = (lessonId, memberId) => sql`
  delete from lessons_done where lesson_id = ${lessonId} and member_id = ${memberId}`;
export const isFinished = async (courseId, memberId) => (await sql`
  select from lessons l where course_id = ${courseId}
    and not exists (select from lessons_done where lesson_id = l.id and member_id = ${memberId}) limit 1`).length === 0;

/* For admins */
export const all = () => sql`
  select c.*, (select count(*)::int from lessons where course_id = c.id) as lessons,
    (select count(*)::int from (
      select d.member_id from lessons l join lessons_done d on d.lesson_id = l.id where l.course_id = c.id
      group by d.member_id having count(*) = (select count(*) from lessons where course_id = c.id)) x) as finished
  from courses c order by c.active desc, c.title`;

export const find = async id => (await sql`select * from courses where id = ${id}`)[0];
export const lessons = courseId => sql`select * from lessons where course_id = ${courseId} order by position`;

export const insert = async values => (await sql`insert into courses ${sql(values)} returning id`)[0];
export const update = async (id, values) =>
  (await sql`update courses set ${sql(values)} where id = ${id} returning id`)[0];

export const insertLesson = (courseId, { title, body, video }) => sql`
  insert into lessons (course_id, position, title, body, video)
  select ${courseId}::uuid, coalesce(max(position), 0) + 1, ${title}, ${body}, ${video} from lessons where course_id = ${courseId}`;
export const updateLesson = (id, courseId, values) => sql`
  update lessons set ${sql(values)} where id = ${id} and course_id = ${courseId}`;
export const removeLesson = (id, courseId) => sql`delete from lessons where id = ${id} and course_id = ${courseId}`;

/* Swaps a lesson with the one above it */
export async function moveLessonUp(id, courseId, db) {
  const [here] = await db`select * from lessons where id = ${id} and course_id = ${courseId}`;
  if (!here) return;
  const [above] = await db`
    select * from lessons where course_id = ${courseId} and position < ${here.position} order by position desc limit 1`;
  if (!above) return;
  await db`update lessons set position = ${above.position} where id = ${here.id}`;
  await db`update lessons set position = ${here.position} where id = ${above.id}`;
}
