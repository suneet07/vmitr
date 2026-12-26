import { sql } from '../../config/database.js';

export const waitingFor = memberId => sql`
  select r.field, coalesce(k.name, r.value) as value
  from change_requests r left join categories k on r.field = 'category' and k.id::text = r.value
  where r.member_id = ${memberId} and r.status = 'waiting'`;

/* Every open request, with the old and the new words */
export const waiting = () => sql`
  select r.*, m.name,
    case r.field when 'name' then m.name when 'company' then m.company else k.name end as old, coalesce(n.name, r.value) as new
  from change_requests r
  join members m on m.id = r.member_id
  left join categories k on k.id = m.category_id
  left join categories n on r.field = 'category' and n.id::text = r.value
  where r.status = 'waiting' order by r.created_at`;

/* A second request for the same field replaces the first */
export const save = (memberId, field, value) => sql`
  insert into change_requests (member_id, field, value) values (${memberId}, ${field}, ${value})
  on conflict (member_id, field) where status = 'waiting' do update set value = excluded.value, created_at = now()`;

export const answer = async (id, status, db) => (await db`
  update change_requests set status = ${status} where id = ${id} and status = 'waiting' returning *`)[0];
