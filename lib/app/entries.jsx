import 'server-only';
import { notFound } from 'next/navigation';
import { sql } from './db';
import { isId } from './forms';

export const colleagues = me => sql`
  select m.id, m.name, m.company, k.name as category from members m left join categories k on k.id = m.category_id
  where m.chapter_id = ${me.chapter_id} and m.status = 'active' and m.id <> ${me.id} order by m.name`;

/* An entry of this person that is still open for changes, or "page not found" */
export async function openEntry(table, owner, me, id) {
  if (!id) return null;
  const [entry] = isId(id) ? await sql`select * from ${sql(table)} where id = ${id} and ${sql(owner)} = ${me.id} and meeting_id is null` : [];
  return entry ?? notFound();
}

export const personOption = person => <option key={person.id} value={person.id}>{[person.name, person.company || person.category].filter(Boolean).join(', ')}</option>;
