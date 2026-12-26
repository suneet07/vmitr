import { sql } from '../../config/database.js';

/* `mine` is true when this member is the one who has to answer */
export const list = memberId => sql`
  select m.id, m.name, m.company, m.phone, m.photo_id, k.name as category, c.name as chapter, x.accepted, x.asked = ${memberId} as mine
  from connections x join members m on m.id = case when x.asked = ${memberId} then x.asked_by else x.asked end
  left join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
  where (x.asked = ${memberId} or x.asked_by = ${memberId}) and m.status = 'active' order by x.accepted, m.name`;

export const between = async (one, other) => (await sql`
  select accepted from connections where (asked_by = ${one} and asked = ${other}) or (asked = ${one} and asked_by = ${other})`)[0];

export const ask = async (askedBy, asked) => (await sql`
  insert into connections ${sql({ asked_by: askedBy, asked })} on conflict do nothing returning asked`)[0];

/* Only the person who was asked can accept */
export const accept = (askedBy, asked) => sql`
  update connections set accepted = true where asked_by = ${askedBy} and asked = ${asked}`;

export const remove = (one, other) => sql`
  delete from connections where (asked_by = ${one} and asked = ${other}) or (asked_by = ${other} and asked = ${one})`;
