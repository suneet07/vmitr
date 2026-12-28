import { sql } from '../../config/database.js';

/* Everything but the file itself */
const columns = sql`l.id, l.title, l.about, l.audience, l.link, l.file_name, length(l.file_data) as size, l.created_at, l.chapter_id, c.name as chapter`;

/* What one person may open. Papers for leaders need a job, or chapters they look after. */
const allowed = me => {
  if (me.is_admin) return sql`true`;
  const leads = me.jobs.length > 0 || me.regions.length > 0 || me.advises.length > 0;
  return sql`(l.audience = 'everyone' ${leads ? sql`or l.audience = 'leaders'` : sql``}) and (
    l.chapter_id is null or l.chapter_id = ${me.chapter_id} or c.region_id = any(${me.regions}::uuid[]) or c.id = any(${me.advises}::uuid[]))`;
};

/* An admin's own page shows only what is for all of Vmitr and their own chapter */
export const forMember = me => sql`
  select ${columns} from library l left join chapters c on c.id = l.chapter_id
  where ${allowed(me)} and (l.chapter_id is null or l.chapter_id = ${me.chapter_id}) order by l.chapter_id is not null, l.title`;

export const addedFor = chapterId => sql`
  select ${columns} from library l left join chapters c on c.id = l.chapter_id
  where l.chapter_id is not distinct from ${chapterId} order by l.title`;

export const findFile = async (id, me) => (await sql`
  select l.file_name, l.file_type, l.file_data from library l left join chapters c on c.id = l.chapter_id
  where l.id = ${id} and l.file_data is not null and ${allowed(me)}`)[0];

export const insert = values => sql`insert into library ${sql(values)}`;
export const remove = async (id, chapterId) => (await sql`
  delete from library where id = ${id} and chapter_id is not distinct from ${chapterId} returning title`)[0];
