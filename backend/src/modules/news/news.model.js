import { sql } from '../../config/database.js';

/* News without a chapter is for all of Vmitr */
export const forMember = me => sql`
  select n.*, c.name as chapter from news n left join chapters c on c.id = n.chapter_id
  where n.chapter_id is null or n.chapter_id = ${me.chapter_id} order by n.published_on desc, n.title limit 50`;

export const writtenFor = chapterId => sql`
  select * from news where chapter_id is not distinct from ${chapterId} order by published_on desc, title limit 100`;

/* For the meeting presenter: the last 30 days */
export const recentFor = chapterId => sql`
  select title, body from news
  where (chapter_id = ${chapterId} or chapter_id is null) and published_on > india_today() - 30 order by published_on desc limit 4`;

export const publicFor = chapterId => sql`
  select id, title, body, published_on from news
  where is_public and (chapter_id = ${chapterId} or chapter_id is null) order by published_on desc, title limit 6`;

export const insert = values => sql`insert into news ${sql(values)}`;
export const update = (id, chapterId, values) => sql`
  update news set ${sql(values)} where id = ${id} and chapter_id is not distinct from ${chapterId}`;
export const remove = (id, chapterId) => sql`
  delete from news where id = ${id} and chapter_id is not distinct from ${chapterId}`;
