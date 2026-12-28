import { sql } from '../../config/database.js';

/* Business this member received, with the amounts. Only they see these. */
export const received = memberId => sql`
  select b.*, coalesce(m.name, b.giver_name) as other, r.contact_name
  from business b left join members m on m.id = b.giver_id left join referrals r on r.id = b.referral_id
  where b.member_id = ${memberId} order by b.received_on desc limit 200`;

/* Business others received thanks to this member. The amount is left out on purpose. */
export const thanksTo = memberId => sql`
  select b.id, b.kind, b.received_on, m.name as other from business b join members m on m.id = b.member_id
  where b.giver_id = ${memberId} order by b.received_on desc limit 200`;

export const findOpen = async (id, memberId) => (await sql`
  select * from business where id = ${id} and member_id = ${memberId} and meeting_id is null`)[0];

export const hasGiver = async (id, memberId, giverId) => (await sql`
  select from business where id = ${id} and member_id = ${memberId} and giver_id = ${giverId}`).length > 0;

export const insert = (values, db) => db`insert into business ${db(values)}`;

export const update = async (id, memberId, values) => (await sql`
  update business set ${sql(values)} where id = ${id} and member_id = ${memberId} and meeting_id is null returning id`)[0];

export const remove = async (id, memberId) => (await sql`
  delete from business where id = ${id} and member_id = ${memberId} and meeting_id is null returning id`)[0];
