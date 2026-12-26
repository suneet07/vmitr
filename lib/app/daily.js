import 'server-only';
import { sql } from './db';
import { addDays, day, longDay, time, today } from './format';
import { tell } from './mail';
import { weeks } from './mentoring';

/* Everything Vmitr sends by itself, once a day. Each email has its own key, so running this again sends nothing twice. */
export async function runDaily() {
  const now = today();
  const start = (await sql`select coalesce(max(id), 0)::int as id from emails`)[0].id;
  const visits = (status, from, to) => sql`
    select v.id, v.name, v.email, v.invited_by, c.name as chapter, c.slug, m.held_on, m.start_time, m.venue from visitors v join meetings m on m.id = v.meeting_id join chapters c on c.id = v.chapter_id
    where v.status = ${status} and v.email <> '' and m.held_on between ${from} and ${to} and m.status <> 'holiday'`;

  for (const row of await visits('confirmed', addDays(now, 1), addDays(now, 1))) await tell('visit_reminder', row.email, { name: row.name, chapter: row.chapter, when: `${longDay(row.held_on)} at ${time(row.start_time)}`, venue: row.venue }, { once: `visit_reminder:${row.id}:${row.held_on}` });
  for (const row of await visits('attended', addDays(now, -7), addDays(now, -1))) await tell('visit_thanks', row.email, { name: row.name, chapter: row.chapter }, { href: `/apply/${row.slug}`, once: `visit_thanks:${row.id}` });
  for (const row of await visits('missed', addDays(now, -7), addDays(now, -1))) await tell('visit_missed', row.email, { name: row.name, chapter: row.chapter }, { href: `/visit/${row.slug}`, once: `visit_missed:${row.id}` });

  const talks = await sql`
    select s.*, p.name, p.email, c.name as chapter, m.held_on from speakers s join meetings m on m.id = s.meeting_id join members p on p.id = s.member_id join chapters c on c.id = m.chapter_id
    where s.status <> 'declined' and m.status = 'planned' and m.held_on between ${addDays(now, 1)} and ${addDays(now, 3)} and p.status = 'active'`;
  for (const row of talks) await tell('speaker_reminder', row.email, { name: row.name, chapter: row.chapter, when: longDay(row.held_on), topic: row.topic || 'not chosen yet' }, { href: '/dashboard/meetings', once: `speaker:${row.meeting_id}:${row.member_id}` });

  const renewals = await sql`select id, name, email, renews_on, renews_on - india_today() as days from members where status = 'active' and chapter_id is not null and renews_on between ${addDays(now, -60)} and ${addDays(now, 30)}`;
  for (const row of renewals) {
    const step = row.days <= -7 ? 'late' : row.days <= 0 ? 0 : row.days <= 7 ? 7 : 30;
    await tell(step === 'late' ? 'renewal_late' : 'renewal', row.email, { name: row.name, when: day(row.renews_on) }, { href: '/dashboard/membership', once: `renewal:${row.id}:${row.renews_on}:${step}` });
  }

  const pairs = await sql`
    select g.id, g.mentee_id, 1 + (india_today() - g.started_on) / 7 as week, a.id as a, a.name as a_name, a.email as a_email, b.id as b, b.name as b_name, b.email as b_email
    from mentoring g join members a on a.id = g.mentee_id join members b on b.id = g.mentor_id where a.status = 'active' and b.status = 'active' and india_today() - g.started_on between 7 and 55`;
  for (const row of pairs) for (const [me, other] of [['a', 'b'], ['b', 'a']]) await tell('mentoring', row[`${me}_email`], { name: row[`${me}_name`], mentor: row[`${other}_name`], week: row.week, task: weeks[row.week - 1] }, { href: '/dashboard/meetings', once: `mentoring:${row.mentee_id}:${row[me]}:${row.week}` });

  const half = `${now.slice(0, 4)}-${now.slice(5, 7) <= '06' ? 1 : 2}`;
  const quiet = await sql`select id, name, email from members m where status = 'active' and chapter_id is not null and joined_on <= india_today() - 90 and not exists (select from feedback where member_id = m.id and at > now() - interval '90 days')`;
  for (const row of quiet) await tell('feedback', row.email, { name: row.name }, { href: '/dashboard/feedback', once: `feedback:${row.id}:${half}` });

  /* The email log keeps two years */
  await sql`delete from emails where at < now() - interval '2 years'`;
  await sql`delete from helper_questions where at < now() - interval '2 days'`;
  return (await sql`select count(*)::int as count from emails where id > ${start}`)[0].count;
}
