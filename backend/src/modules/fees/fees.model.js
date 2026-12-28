import { sql } from '../../config/database.js';

/* The newest price that has started, the chapter's own before its region's, and that before the general one */
export const current = async (chapterId, kind, years) => (await sql`
  select amount from fees
  where kind = ${kind} and years = ${years} and starts_on <= india_today() and (
    chapter_id = ${chapterId} or region_id = (select region_id from chapters where id = ${chapterId}) or (chapter_id is null and region_id is null))
  order by chapter_id is null, region_id is null, starts_on desc, created_at desc limit 1`)[0];

export const list = () => sql`
  select f.*, c.name as chapter, r.name as region
  from fees f left join chapters c on c.id = f.chapter_id left join regions r on r.id = f.region_id
  order by f.kind, r.name nulls first, c.name nulls first, f.years, f.starts_on desc`;

export const insert = values => sql`insert into fees ${sql(values)}`;
export const remove = async id => (await sql`delete from fees where id = ${id} returning *`)[0];
