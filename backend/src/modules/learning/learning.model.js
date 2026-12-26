import { sql } from '../../config/database.js';

export const list = memberId => sql`
  select * from learning where member_id = ${memberId} order by learned_on desc limit 200`;

export const hoursInHalfYear = async memberId => (await sql`
  select coalesce(sum(hours), 0)::int as hours from learning
  where member_id = ${memberId} and learned_on > india_today() - 182`)[0].hours;

/* `source` marks hours that Vmitr added by itself. It is unique, so a course or event counts once. */
export const insert = values => sql`insert into learning ${sql(values)} on conflict do nothing`;

export const remove = async (id, memberId) => (await sql`
  delete from learning where id = ${id} and member_id = ${memberId} and meeting_id is null and source is null returning id`)[0];

/* Adds an event's hours for everyone who came, and takes them back from people whose tick was removed */
export async function syncEvent(event, db) {
  await db`
    delete from learning l where l.meeting_id is null and l.source in (
      select 'event:' || event_id || ':' || member_id from bookings where event_id = ${event.id} and not came)`;
  if (!event.learning_hours) return;
  await db`
    insert into learning (chapter_id, member_id, kind, title, hours, learned_on, source)
    select m.chapter_id, m.id, 'event', ${event.title}, ${event.learning_hours}, ${event.held_on}, 'event:' || b.event_id || ':' || m.id
    from bookings b join members m on m.id = b.member_id
    where b.event_id = ${event.id} and b.came and m.chapter_id is not null on conflict do nothing`;
}
