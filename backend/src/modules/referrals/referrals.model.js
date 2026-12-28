import { sql } from '../../config/database.js';

/* Referrals given to this member. The ones that still need a first call come first. */
export const received = memberId => sql`
  select r.*, m.name as other, exists (select from business where referral_id = r.id) as recorded
  from referrals r join members m on m.id = r.giver_id
  where r.receiver_id = ${memberId}
  order by (r.status in ('new', 'no_reply')) desc, r.given_on desc, r.status_at desc limit 200`;

export const given = memberId => sql`
  select r.*, m.name as other from referrals r join members m on m.id = r.receiver_id
  where r.giver_id = ${memberId} order by r.given_on desc, r.status_at desc limit 200`;

/* An entry belongs to the weekly meeting that closed it. Until then its writer can change it. */
export const findOpen = async (id, giverId) => (await sql`
  select * from referrals where id = ${id} and giver_id = ${giverId} and meeting_id is null`)[0];

export const findReceived = async (id, receiverId) => (await sql`
  select r.id, r.contact_name, r.giver_id, m.name as giver, exists (select from business where referral_id = r.id) as earlier
  from referrals r join members m on m.id = r.giver_id where r.id = ${id} and r.receiver_id = ${receiverId}`)[0];

export const insert = values => sql`insert into referrals ${sql(values)}`;

export const update = async (id, giverId, values) => (await sql`
  update referrals set ${sql(values)}
  where id = ${id} and giver_id = ${giverId} and meeting_id is null and status = 'new' returning id`)[0];

export const remove = async (id, giverId) => (await sql`
  delete from referrals where id = ${id} and giver_id = ${giverId} and meeting_id is null and status = 'new' returning id`)[0];

/* `stage` remembers how far a referral got, also when it is lost later: 0 new, 1 contacted, 2 in talks, 3 won */
export const move = async (id, receiverId, status, stage) => (await sql`
  update referrals set status = ${status}, status_at = now(), stage = ${stage ?? sql`least(stage, 2)`}
  where id = ${id} and receiver_id = ${receiverId} returning id`)[0];

export const markWon = (id, db) => db`
  update referrals set status = 'won', stage = 3, status_at = now() where id = ${id} and status <> 'won'`;
