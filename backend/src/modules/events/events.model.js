import { sql } from '../../config/database.js';

/* Events for one member, with their booking and what they owe for it */
const seenBy = memberId => sql`
  select e.*, c.name as chapter, b.id as booking, b.came, p.id as payment, p.status as paid, p.total,
    (select count(*)::int from bookings where event_id = e.id) as taken
  from events e left join chapters c on c.id = e.chapter_id
  left join bookings b on b.event_id = e.id and b.member_id = ${memberId}
  left join payments p on p.booking_id = b.id and p.status <> 'cancelled'`;

export const coming = me => sql`
  ${seenBy(me.id)} where e.held_on >= india_today() and not e.cancelled and (e.chapter_id is null or e.chapter_id = ${me.chapter_id})
  order by e.held_on`;
export const past = me => sql`
  ${seenBy(me.id)} where e.held_on < india_today() and b.id is not null order by e.held_on desc limit 50`;

/* Locks the event, so two people cannot take the last place */
export const lockBookable = async (id, me, db) => (await db`
  select * from events where id = ${id} and not cancelled and held_on >= india_today()
    and (chapter_id is null or chapter_id = ${me.chapter_id}) for update`)[0];

export const countBookings = async (id, db) =>
  (await db`select count(*)::int as count from bookings where event_id = ${id}`)[0].count;

export const book = async (id, memberId, db) => (await db`
  insert into bookings ${db({ event_id: id, member_id: memberId })} on conflict do nothing returning id`)[0];

export const lockBooking = async (id, memberId, db) => (await db`
  select b.id from bookings b join events e on e.id = b.event_id
  where b.event_id = ${id} and b.member_id = ${memberId} and e.held_on >= india_today() for update of b`)[0];

export const removeBooking = (bookingId, db) => db`delete from bookings where id = ${bookingId}`;

/* For admins */
export const all = () => sql`
  select e.*, c.name as chapter, (select count(*)::int from bookings where event_id = e.id) as booked
  from events e left join chapters c on c.id = e.chapter_id order by e.held_on desc limit 200`;

export const find = async id => (await sql`select * from events where id = ${id}`)[0];

export const bookings = id => sql`
  select b.id, b.came, m.name, m.phone, p.status
  from bookings b join members m on m.id = b.member_id left join payments p on p.booking_id = b.id and p.status <> 'cancelled'
  where b.event_id = ${id} order by m.name`;

export const insert = values => sql`insert into events ${sql(values)}`;
export const update = (id, values) => sql`update events set ${sql(values)} where id = ${id}`;
export const cancel = async (id, db) => (await db`
  update events set cancelled = true where id = ${id} and not cancelled returning title, chapter_id`)[0];

export const lockStarted = async (id, db) => (await db`
  select * from events where id = ${id} and held_on <= india_today() for update`)[0];
export const markCame = (id, bookingIds, db) => db`
  update bookings set came = (id = any(${bookingIds}::uuid[])) where event_id = ${id}`;
