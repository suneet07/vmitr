import { sql } from '../../config/database.js';

const named = sql`
  select p.*, coalesce(m.name, a.name) as who, coalesce(m.phone, a.phone) as phone
  from payments p left join members m on m.id = p.member_id left join applications a on a.id = p.application_id`;

export const due = chapterId => sql`${named} where p.chapter_id = ${chapterId} and p.status = 'due' order by p.created_at limit 300`;
export const received = (chapterId, { from, to }) => sql`
  ${named} where p.chapter_id = ${chapterId} and p.status = 'paid' and p.paid_on between ${from} and ${to}
  order by p.paid_on desc, p.invoice_no desc limit 1000`;
export const total = async (chapterId, { from, to }) => (await sql`
  select coalesce(sum(total), 0) as total from payments
  where chapter_id = ${chapterId} and status = 'paid' and method <> 'test' and paid_on between ${from} and ${to}`)[0].total;
export const isDueIn = async (chapterId, id) =>
  (await sql`select from payments where id = ${id} and chapter_id = ${chapterId} and status = 'due'`).length > 0;

/* Everyone's renewal date, the nearest first */
export const renewals = chapterId => sql`
  select id, name, phone, renews_on, renews_on - india_today() as days from members
  where chapter_id = ${chapterId} and status = 'active' order by renews_on nulls last, name`;

/* The chapter's own money book, with the balance after each line */
export const book = chapterId => sql`
  select e.id, e.direction, e.amount, e.what, e.happened_on, m.name as by,
    sum(case when e.direction = 'in' then e.amount else -e.amount end) over (order by e.happened_on, e.created_at, e.id)::bigint as balance
  from money_entries e left join members m on m.id = e.member_id
  where e.chapter_id = ${chapterId} order by e.happened_on desc, e.created_at desc, e.id desc limit 1000`;
export const insertEntry = values => sql`insert into money_entries ${sql(values)}`;
export const removeEntry = async (id, chapterId) => (await sql`
  delete from money_entries where id = ${id} and chapter_id = ${chapterId} returning *`)[0];
