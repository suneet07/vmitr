import { sql } from '../../config/database.js';

const finished = sql`not exists (
  select from lessons l where l.course_id = g.course_id and not exists (select from lessons_done where lesson_id = l.id and member_id = g.member_id))`;

export const members = chapterId => sql`
  select m.id, m.name, m.photo_id,
    (select coalesce(sum(hours), 0)::int from learning where member_id = m.id and learned_on > india_today() - 182) as hours,
    (select max(learned_on) from learning where member_id = m.id) as last
  from members m where m.chapter_id = ${chapterId} and m.status = 'active' order by hours, m.name`;

export const assignments = chapterId => sql`
  select g.id, g.due_on, m.name, m.phone, c.title, ${finished} as finished, g.due_on < india_today() as late,
    (select count(*)::int from lessons where course_id = c.id) as lessons,
    (select count(*)::int from lessons_done d join lessons l on l.id = d.lesson_id where l.course_id = c.id and d.member_id = g.member_id) as done
  from course_assignments g join members m on m.id = g.member_id join courses c on c.id = g.course_id
  where m.chapter_id = ${chapterId} and m.status = 'active' order by finished, g.due_on, m.name limit 300`;

/* Courses that can be given out: open, and with at least one lesson */
export const courses = () => sql`
  select id, title, job from courses c where active and exists (select from lessons where course_id = c.id) order by title`;
export const findCourse = async id => (await sql`
  select id, title from courses c where id = ${id} and active and exists (select from lessons where course_id = c.id)`)[0];

export const topics = chapterId => sql`
  select id, held_on, learning_topic from meetings
  where chapter_id = ${chapterId} and status = 'planned' and held_on >= india_today() order by held_on limit 8`;
export const saveTopic = async (id, chapterId, topic) => (await sql`
  update meetings set learning_topic = ${topic} where id = ${id} and chapter_id = ${chapterId} and status = 'planned' returning id`)[0];

/* Gives a course to people who do not have it yet. For those who do, only the date changes. Returns the new ones. */
export const assign = rows => sql`
  insert into course_assignments ${sql(rows)}
  on conflict (course_id, member_id) do update set due_on = excluded.due_on returning member_id, xmax = 0 as is_new`;
export const unassign = (id, chapterId) => sql`
  delete from course_assignments g using members m where m.id = g.member_id and g.id = ${id} and m.chapter_id = ${chapterId}`;

/* For an admin: everyone, or only one chapter or job */
export const everyone = ({ chapter, job }) => sql`
  select id, name, email from members m where status = 'active' and chapter_id is not null
    ${chapter ? sql`and chapter_id = ${chapter}` : sql``}
    ${job ? sql`and exists (select from jobs where member_id = m.id and job = ${job})` : sql``}`;

export const addHours = rows => sql`insert into learning ${sql(rows)}`;
