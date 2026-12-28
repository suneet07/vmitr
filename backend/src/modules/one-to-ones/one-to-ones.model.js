import { sql } from '../../config/database.js';

/* One entry counts for both people, so both see it */
export const list = memberId => sql`
  select o.*, m.name as other from one_to_ones o
  join members m on m.id = case when o.member_id = ${memberId} then o.other_id else o.member_id end
  where o.member_id = ${memberId} or o.other_id = ${memberId} order by o.met_on desc limit 200`;

export const findOpen = async (id, memberId) => (await sql`
  select * from one_to_ones where id = ${id} and member_id = ${memberId} and meeting_id is null`)[0];

export const insert = values => sql`insert into one_to_ones ${sql(values)}`;

export const update = async (id, memberId, values) => (await sql`
  update one_to_ones set ${sql(values)} where id = ${id} and member_id = ${memberId} and meeting_id is null returning id`)[0];

export const remove = async (id, memberId) => (await sql`
  delete from one_to_ones where id = ${id} and member_id = ${memberId} and meeting_id is null returning id`)[0];
