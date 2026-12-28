import { sql } from '../../config/database.js';

/* An empty text means the member was asked and has not written yet */
export const writtenBy = memberId => sql`
  select t.*, m.name, m.id as other from testimonials t join members m on m.id = t.to_id
  where t.from_id = ${memberId} and t.text <> '' order by t.created_at desc`;

export const about = memberId => sql`
  select t.*, m.name, m.id as other from testimonials t join members m on m.id = t.from_id
  where t.to_id = ${memberId} and t.text <> '' order by t.created_at desc`;

export const askedOf = memberId => sql`
  select t.id, m.id as other, m.name from testimonials t join members m on m.id = t.to_id
  where t.from_id = ${memberId} and t.text = '' and m.status = 'active'`;

/* On a member's page: the ones they chose to show */
export const shownFor = memberId => sql`
  select t.id, t.text, m.name, m.company from testimonials t join members m on m.id = t.from_id
  where t.to_id = ${memberId} and t.text <> '' and t.shown order by t.created_at desc limit 30`;

export const ask = async (fromId, toId) => (await sql`
  insert into testimonials (from_id, to_id) values (${fromId}, ${toId}) on conflict do nothing returning id`)[0];

export const find = async (fromId, toId) => (await sql`
  select text from testimonials where from_id = ${fromId} and to_id = ${toId}`)[0];

export const save = (fromId, toId, text) => sql`
  insert into testimonials ${sql({ from_id: fromId, to_id: toId, text })}
  on conflict (from_id, to_id) do update set text = excluded.text, created_at = now()`;

export const show = (id, toId, shown) => sql`update testimonials set shown = ${shown} where id = ${id} and to_id = ${toId}`;
export const remove = (id, fromId) => sql`delete from testimonials where id = ${id} and from_id = ${fromId}`;
