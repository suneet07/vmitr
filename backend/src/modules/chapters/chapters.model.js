import { sql } from '../../config/database.js';

export const all = () => sql`select * from chapters order by name`;
export const active = () => sql`select * from chapters where active order by name`;
/* Those the public can see: a planned chapter is still a secret */
export const open = () => sql`select * from chapters where active and stage <> 'planned' order by name`;

export const find = async id => (await sql`select * from chapters where id = ${id}`)[0];

/* For the public pages: open chapters only */
export const findOpen = async slug => (await sql`
  select id, name, slug, area, about, stage, starts_on, meeting_day, meeting_time, venue, map_link,
    (select count(*)::int from members where chapter_id = c.id and status = 'active') as size
  from chapters c where slug = ${slug} and active and stage <> 'planned'`)[0];

export const withSizes = () => sql`
  select c.*, r.name as region, (select count(*)::int from members where chapter_id = c.id and status = 'active') as members
  from chapters c left join regions r on r.id = c.region_id order by c.active desc, c.name`;

export const insert = async (values, db) => (await db`insert into chapters ${db(values)} returning id`)[0];
export const update = async (id, values, db = sql) =>
  (await db`update chapters set ${db(values)} where id = ${id} returning id`)[0];

export const newApplications = async id =>
  (await sql`select count(*)::int as count from applications where chapter_id = ${id} and status = 'new'`)[0].count;
