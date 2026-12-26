import 'server-only';
import { notFound } from 'next/navigation';
import { sql } from './db';
import { isId } from './forms';

/* Who a member can exchange entries with: their own chapter, and people elsewhere they are connected with. For a query on `members m`. */
export const reachable = me => sql`m.status = 'active' and m.id <> ${me.id} and (m.chapter_id = ${me.chapter_id} or exists (
  select from connections where accepted and ((asked_by = m.id and asked = ${me.id}) or (asked = m.id and asked_by = ${me.id}))))`;

export const colleagues = me => sql`
  select m.id, m.name, m.company, k.name as category, case when m.chapter_id <> ${me.chapter_id} then c.name end as elsewhere
  from members m left join categories k on k.id = m.category_id left join chapters c on c.id = m.chapter_id
  where ${reachable(me)} order by m.chapter_id <> ${me.chapter_id}, m.name`;

/* An entry of this person that is still open for changes, or "page not found" */
export async function openEntry(table, owner, me, id) {
  if (!id) return null;
  const [entry] = isId(id) ? await sql`select * from ${sql(table)} where id = ${id} and ${sql(owner)} = ${me.id} and meeting_id is null` : [];
  return entry ?? notFound();
}

export const personOption = person => <option key={person.id} value={person.id}>{[person.name, person.company || person.category, person.elsewhere && `${person.elsewhere} chapter`].filter(Boolean).join(', ')}</option>;
