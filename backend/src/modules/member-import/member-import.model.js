import { sql } from '../../config/database.js';

export const categories = () => sql`select id, lower(name) as name from categories`;
export const emails = () => sql`select email from members where email is not null`;
export const takenSeats = chapterId => sql`
  select category_id from members where chapter_id = ${chapterId} and status <> 'left' and not category_exception`;

export const insertCategory = async (name, db) =>
  (await db`insert into categories (name) values (${name}) on conflict do nothing returning id`)[0];
export const insertMembers = (rows, db) => db`insert into members ${db(rows)}`;
