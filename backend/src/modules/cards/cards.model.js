import { sql } from '../../config/database.js';

/* A member's contact card, by the code in its link. Empty unless the member allowed it. */
export const find = async code => (await sql`
  select m.id, m.name, m.company, m.phone, m.email, m.website, m.city, m.about, m.photo_id, m.invite_code,
    k.name as category, c.name as chapter, c.slug
  from members m join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
  where m.invite_code = ${code} and m.card_public and m.status = 'active'`)[0];
