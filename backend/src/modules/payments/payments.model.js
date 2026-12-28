import { sql } from '../../config/database.js';

export const insert = async (values, db = sql) => (await db`insert into payments ${db(values)} returning id`)[0];
export const update = async (id, values, db = sql) =>
  (await db`update payments set ${db(values)} where id = ${id} returning *`)[0];
export const lock = async (id, db) => (await db`select * from payments where id = ${id} for update`)[0];

/* With the application's private code, which lets its owner see and pay without signing in */
export const findWithCode = async id => (await sql`
  select p.*, a.track_code from payments p left join applications a on a.id = p.application_id where p.id = ${id}`)[0];

export const findByOrder = async (orderId, paise) => (await sql`
  select id from payments where order_id = ${orderId} and (total * 100)::bigint = ${paise}`)[0];

export const ofMember = memberId => sql`
  select * from payments where member_id = ${memberId} and status <> 'cancelled' order by status, created_at desc`;

export const latestOfApplication = async applicationId => (await sql`
  select id, status, label, total, gst, gst_percent from payments
  where application_id = ${applicationId} and status <> 'cancelled' order by created_at desc limit 1`)[0];

/* Who pays: a member, or an applicant who is not a member yet */
export const buyerOf = async (payment, db = sql) => (payment.application_id
  ? await db`select name, company, email, phone, gstin, track_code from applications where id = ${payment.application_id}`
  : await db`select name, company, email, phone, gstin from members where id = ${payment.member_id}`)[0];

/* Cancelling. A payment that was received can never be cancelled here. */
export const cancelOfApplication = (applicationId, db) => db`
  update payments set status = 'cancelled' where application_id = ${applicationId} and status = 'due'`;
export const cancelRenewal = (memberId, db) => db`
  update payments set status = 'cancelled' where member_id = ${memberId} and kind = 'renewal' and status = 'due'`;
export const cancelOfBooking = (bookingId, db) => db`
  update payments set status = 'cancelled' where booking_id = ${bookingId} and status = 'due'`;
export const cancelOfEvent = (eventId, db) => db`
  update payments set status = 'cancelled'
  where status = 'due' and booking_id in (select id from bookings where event_id = ${eventId})`;
export const cancel = async id => (await sql`
  update payments set status = 'cancelled' where id = ${id} and status = 'due' and kind <> 'joining' returning id`)[0];

export const bookingIsPaid = async (bookingId, db) => (await db`
  select from payments where booking_id = ${bookingId} and status = 'paid'`).length > 0;
export const countPaidForEvent = async (eventId, db) => (await db`
  select count(*)::int as count from payments
  where status = 'paid' and booking_id in (select id from bookings where event_id = ${eventId})`)[0].count;

/* Invoice numbers have no gaps and start again each financial year */
export const nextInvoiceNumber = async (year, db) => (await db`
  insert into invoice_numbers (year, last) values (${year}, 1)
  on conflict (year) do update set last = invoice_numbers.last + 1 returning last`)[0].last;

/* The admin's lists */
const named = sql`
  select p.*, coalesce(m.name, a.name) as who, c.name as chapter
  from payments p left join members m on m.id = p.member_id left join applications a on a.id = p.application_id
  left join chapters c on c.id = p.chapter_id`;
export const due = () => sql`${named} where p.status = 'due' order by p.created_at limit 500`;
export const received = ({ from, to }) => sql`
  ${named} where p.status = 'paid' and p.paid_on between ${from} and ${to} order by p.paid_on desc, p.invoice_no desc limit 500`;

export const sums = async ({ from, to }) => (await sql`
  select coalesce(sum(total), 0) as total, coalesce(sum(gst), 0) as gst from payments
  where status = 'paid' and method <> 'test' and paid_on between ${from} and ${to}`)[0];

export const forAccountant = ({ from, to }) => sql`
  select * from payments where status = 'paid' and paid_on between ${from} and ${to} order by paid_on, invoice_no`;
