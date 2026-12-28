import { sql } from '../../config/database.js';

export const update = (memberId, values, db = sql) => db`update members set ${db(values)} where id = ${memberId}`;

export const insertPicture = async (memberId, type, data, db) =>
  (await db`insert into images (member_id, type, data) values (${memberId}, ${type}, ${data}) returning id`)[0];
export const removePicture = (id, db) => db`delete from images where id = ${id}`;

export const gallery = memberId => sql`select id from images where member_id = ${memberId} and gallery order by id`;
/* Adds nothing once the gallery is full */
export const addToGallery = async (memberId, type, data, most) => (await sql`
  insert into images (member_id, type, data, gallery) select ${memberId}::uuid, ${type}, ${data}::bytea, true
  where (select count(*) from images where member_id = ${memberId} and gallery) < ${most} returning id`)[0];
export const removeFromGallery = (id, memberId) => sql`delete from images where id = ${id} and member_id = ${memberId} and gallery`;

/* What waits for this member, for the badges on the More page */
export const counts = async me => (await sql`
  select
    (select count(*) from messages where to_id = ${me.id} and read_at is null)::int as messages,
    (select count(*) from connections where asked = ${me.id} and not accepted)::int as connections,
    (select count(*) from testimonials t join members m on m.id = t.to_id where t.from_id = ${me.id} and t.text = '' and m.status = 'active')::int as testimonials,
    (select count(*) from group_members where member_id = ${me.id} and state = 'invited')::int as groups,
    (select count(*) from payments where member_id = ${me.id} and status = 'due')::int as membership,
    (select count(*) from course_assignments g where member_id = ${me.id} and exists (
      select from lessons l where l.course_id = g.course_id
        and not exists (select from lessons_done where lesson_id = l.id and member_id = ${me.id})))::int as training,
    (select count(*) from events where held_on >= india_today() and not cancelled and (chapter_id is null or chapter_id = ${me.chapter_id}))::int as events`)[0];
