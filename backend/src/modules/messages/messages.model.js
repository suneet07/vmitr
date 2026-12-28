import { sql } from '../../config/database.js';

/* The latest message with each person */
export const conversations = memberId => sql`
  select t.*, m.name, m.photo_id,
    (select count(*)::int from messages where from_id = t.other and to_id = ${memberId} and read_at is null) as unread
  from (
    select distinct on (other) * from (
      select case when from_id = ${memberId} then to_id else from_id end as other, body, at, from_id = ${memberId} as mine
      from messages where from_id = ${memberId} or to_id = ${memberId}) x
    order by other, at desc) t
  join members m on m.id = t.other order by t.at desc limit 200`;

export const between = (one, other) => sql`
  select * from messages where (from_id = ${one} and to_id = ${other}) or (from_id = ${other} and to_id = ${one})
  order by at desc limit 200`;

export const markRead = (fromId, toId) => sql`
  update messages set read_at = now() where from_id = ${fromId} and to_id = ${toId} and read_at is null`;

export const sentInLastHour = async memberId => (await sql`
  select count(*)::int as count from messages where from_id = ${memberId} and at > now() - interval '1 hour'`)[0].count;

export const insert = values => sql`insert into messages ${sql(values)}`;
