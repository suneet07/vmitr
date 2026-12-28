import { sql } from '../../config/database.js';

export const insert = (memberId, what, chapterId, db = sql) => db`
  insert into activity (member_id, chapter_id, what) values (${memberId}, ${chapterId}, ${what})`;

export const list = (limit, offset) => sql`
  select a.*, m.name, c.name as chapter
  from activity a left join members m on m.id = a.member_id left join chapters c on c.id = a.chapter_id
  order by a.at desc, a.id desc limit ${limit} offset ${offset}`;
