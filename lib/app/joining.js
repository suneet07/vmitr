import 'server-only';
import { sql } from './db';

export const applicationList = chapterId => sql`
  select a.id, a.name, a.company, a.status, (a.created_at at time zone 'Asia/Kolkata')::date as on, c.name as chapter, c.slug, k.name as category
  from applications a join chapters c on c.id = a.chapter_id left join categories k on k.id = a.category_id
  where ${chapterId ? sql`a.chapter_id = ${chapterId}` : sql`true`} order by a.status = 'new' desc, a.created_at desc limit 500`;
