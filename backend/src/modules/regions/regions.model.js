import { sql } from '../../config/database.js';

export const names = () => sql`select id, name from regions order by name`;

export const all = () => sql`
  select r.*,
    array(select name from chapters where region_id = r.id order by name) as chapters,
    array(select m.name from region_managers g join members m on m.id = g.member_id where g.region_id = r.id and m.status = 'active' order by m.name) as managers
  from regions r order by r.name`;

export const insert = values => sql`insert into regions ${sql(values)}`;
export const update = async (id, values) => (await sql`update regions set ${sql(values)} where id = ${id} returning id`)[0];

/* Only a region without chapters can go */
export const remove = async id => (await sql`
  delete from regions r where id = ${id} and not exists (select from chapters where region_id = r.id) returning name`)[0];
