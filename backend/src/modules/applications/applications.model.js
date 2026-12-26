import { sql } from '../../config/database.js';

/* Every application, or those of one chapter. The date is the day in India. */
export const list = chapterId => sql`
  select a.id, a.name, a.company, a.status, (a.created_at at time zone 'Asia/Kolkata')::date as on,
    c.name as chapter, c.slug, k.name as category
  from applications a join chapters c on c.id = a.chapter_id left join categories k on k.id = a.category_id
  where ${chapterId ? sql`a.chapter_id = ${chapterId}` : sql`true`}
  order by a.status = 'new' desc, a.created_at desc limit 500`;

export const find = async (id, chapterId) => (await sql`
  select a.*, (a.created_at at time zone 'Asia/Kolkata')::date as on, k.name as category, m.name as host, p.status as payment
  from applications a left join categories k on k.id = a.category_id left join members m on m.id = a.referred_by
  left join payments p on p.application_id = a.id and p.status <> 'cancelled'
  where a.id = ${id} and a.chapter_id = ${chapterId}`)[0];

/* The applicant's own page. The leaders' private note is left out on purpose. */
export const findByCode = async code => (await sql`
  select a.id, a.name, a.status, c.name as chapter from applications a join chapters c on c.id = a.chapter_id
  where a.track_code = ${code}`)[0];

/* Categories for the public form, and who holds each one for the admin's form */
export const categoriesTaken = chapterId => sql`
  select k.id, k.name, exists (
    select from members where chapter_id = ${chapterId} and category_id = k.id and status <> 'left') as taken
  from categories k where k.active order by k.name`;

export const categoriesWithHolders = (chapterId, chosen) => sql`
  select k.id, k.name, (
    select name from members
    where chapter_id = ${chapterId} and category_id = k.id and status <> 'left' and not category_exception limit 1) as holder
  from categories k where k.active or k.id = ${chosen} order by k.name`;

export const sentInLastHour = async chapterId => (await sql`
  select count(*)::int as count from applications where chapter_id = ${chapterId} and created_at > now() - interval '1 hour'`)[0].count;

/* Returns nothing when this email address already has an open application */
export const insert = async values => (await sql`
  insert into applications ${sql(values)}
  on conflict (chapter_id, email) where status in ('new', 'recommended', 'approved') do nothing returning id`)[0];

/* Moves an application on, only from one of the given statuses. Returns nothing if it was already answered. */
export const move = async (id, from, values, db) => (await db`
  update applications set ${db(values)} where id = ${id} and status in ${db(from)} returning id`)[0];

export const withdraw = async (code, db) => (await db`
  update applications set status = 'withdrawn'
  where track_code = ${code} and status in ('new', 'recommended', 'approved') returning id`)[0];

export const lock = async (id, db) => (await db`
  select a.*, c.name as chapter from applications a join chapters c on c.id = a.chapter_id where a.id = ${id} for update of a`)[0];

export const markJoined = (id, memberId, db) => db`
  update applications set status = 'joined', member_id = ${memberId} where id = ${id}`;

export const removeClosed = async id => (await sql`
  delete from applications a where id = ${id} and status in ('declined', 'withdrawn')
    and not exists (select from payments where application_id = a.id and status = 'paid') returning chapter_id, email`)[0];
