import 'server-only';
import { sql } from './db';

/* Keeps the next five weekly meetings on the calendar, plus today's if it falls on the meeting day */
export const planMeetings = chapterId => sql`
  insert into meetings (chapter_id, held_on, start_time, venue)
  select c.id, d::date, c.meeting_time, c.venue
  from chapters c, generate_series(india_today(), india_today() + 34, interval '1 day') d
  where c.id = ${chapterId} and c.active and extract(dow from d) = c.meeting_day
  on conflict do nothing`;

/* After a chapter's day, time or venue changes: untouched coming meetings are planned again, the rest get the new time and venue */
export async function replanMeetings(db, chapterId) {
  await db`
    delete from meetings m where chapter_id = ${chapterId} and status = 'planned' and held_on > india_today()
      and extract(dow from held_on) <> (select meeting_day from chapters where id = ${chapterId})
      and not exists (select from visitors where meeting_id = m.id) and not exists (select from attendance where meeting_id = m.id)`;
  await db`
    update meetings m set start_time = c.meeting_time, venue = c.venue from chapters c
    where c.id = m.chapter_id and c.id = ${chapterId} and m.status = 'planned' and m.held_on > india_today()`;
}

/* What a meeting closes: entries of the chapter up to its date that no earlier meeting has closed */
export const entryTables = [['referrals', 'given_on'], ['business', 'received_on'], ['one_to_ones', 'met_on'], ['learning', 'learned_on']];
