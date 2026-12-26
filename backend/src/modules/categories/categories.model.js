import { sql } from '../../config/database.js';

export const active = () => sql`select id, name from categories where active order by name`;

export const isActive = async id => (await sql`select from categories where id = ${id} and active`).length > 0;

export const all = () => sql`
  select k.*, (select count(*)::int from members where category_id = k.id and status <> 'left') as members
  from categories k order by k.active desc, k.name`;

/* Every category that can be chosen, and who has it in this chapter */
export const inChapter = chapterId => sql`
  select k.name, k.family, (
    select string_agg(m.name, ', ') from members m
    where m.category_id = k.id and m.chapter_id = ${chapterId} and m.status <> 'left') as people
  from categories k where k.active order by k.name`;

export const insert = values => sql`insert into categories ${sql(values)}`;
export const update = (id, values) => sql`update categories set ${sql(values)} where id = ${id}`;
