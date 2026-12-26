import { sql } from '../../config/database.js';

/* `open` is true when the member lets anyone see their contact card */
export const find = async id => (await sql`
  select i.type, i.data, m.card_public and m.status = 'active' as open
  from images i join members m on m.id = i.member_id where i.id = ${id}`)[0];
