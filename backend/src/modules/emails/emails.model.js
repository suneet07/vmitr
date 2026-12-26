import { sql } from '../../config/database.js';

/* `once` is unique: writing the same key again returns nothing */
export const insert = async row => (await sql`
  insert into emails ${sql(row)} on conflict (once) do nothing returning id`)[0];

export const update = (id, values) => sql`update emails set ${sql(values)} where id = ${id}`;

export const list = (limit, offset) => sql`select * from emails order by id desc limit ${limit} offset ${offset}`;

export const lastId = async () => (await sql`select coalesce(max(id), 0)::int as id from emails`)[0].id;
export const countAfter = async id => (await sql`select count(*)::int as count from emails where id > ${id}`)[0].count;

export const removeOld = () => sql`delete from emails where at < now() - interval '2 years'`;
export const removeTo = (address, db = sql) => db`delete from emails where to_email = ${address}`;

/* The admin's own words for the automatic emails */
export const allWording = () => sql`select * from wording`;
export const findWording = async key => (await sql`select * from wording where key = ${key}`)[0];
export const saveWording = row => sql`insert into wording ${sql(row)} on conflict (key) do update set ${sql(row)}`;
export const removeWording = key => sql`delete from wording where key = ${key}`;

/* Emails an admin writes to members */
export const insertMailing = async row => (await sql`insert into mailings ${sql(row)} returning id`)[0];

export const mailings = () => sql`
  select g.*, m.name,
    (select count(*)::int from emails where mailing_id = g.id and status = 'sent') as sent,
    (select count(*)::int from emails where mailing_id = g.id and status = 'failed') as failed
  from mailings g left join members m on m.id = g.member_id
  order by g.created_at desc limit 30`;

export const mailable = () => sql`
  select m.id, m.name, m.status, m.chapter_id, c.name as chapter, m.renews_on - india_today() as days,
    array(select job from jobs where member_id = m.id) as jobs
  from members m left join chapters c on c.id = m.chapter_id
  where m.email is not null and m.status <> 'left' order by m.name`;

export const addressees = ids => sql`
  select id, name, email from members
  where id in ${sql(ids)} and email is not null and status <> 'left' order by name`;
