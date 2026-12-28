import { sql } from '../../config/database.js';

export const insert = values => sql`insert into feedback ${sql(values)}`;

/* Each member's latest answer of the last year */
export const mood = async () => (await sql`
  select round(avg(score), 1)::float as score, count(*)::int as people from (
    select distinct on (member_id) score from feedback where at > now() - interval '1 year' order by member_id, at desc) x`)[0];

export const comments = () => sql`
  select f.*, m.name, c.name as chapter from feedback f join members m on m.id = f.member_id left join chapters c on c.id = m.chapter_id
  where f.comment <> '' order by f.at desc limit 30`;
