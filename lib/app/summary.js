import 'server-only';
import { sql } from './db';
import { longDay, plural } from './format';
import { tell } from './mail';

/* What happened at one submitted meeting, for the presenter and the summary email. Business amounts stay out. */
export async function meetingNumbers(meetingId) {
  const [row] = await sql`select
    (select count(*) from attendance where meeting_id = ${meetingId} and mark in ('present', 'late', 'substitute'))::int as came,
    (select count(*) from attendance where meeting_id = ${meetingId})::int as members,
    (select count(*) from referrals where meeting_id = ${meetingId})::int as referrals,
    (select count(*) from one_to_ones where meeting_id = ${meetingId})::int as meets,
    (select count(*) from visitors where meeting_id = ${meetingId} and status in ('attended', 'joined'))::int as visitors,
    (select count(*) from business where meeting_id = ${meetingId})::int as business`;
  return row;
}

/* One email for each active member, at most once for each meeting */
export async function sendSummary(meeting, chapter) {
  const [now, people, [next]] = await Promise.all([
    meetingNumbers(meeting.id),
    sql`select id, name, email from members where chapter_id = ${chapter.id} and status = 'active'
      and not exists (select from emails where once = 'summary:' || ${meeting.id}::text || ':' || members.id::text)`,
    sql`select held_on from meetings where chapter_id = ${chapter.id} and status = 'planned' and held_on >= india_today() order by held_on limit 1`,
  ]);
  const summary = [`${now.came} of ${plural(now.members, 'member')} took part`, plural(now.referrals, 'referral'), plural(now.meets, 'one-to-one'), plural(now.visitors, 'visitor'), next && `Next meeting: ${longDay(next.held_on)}`].filter(Boolean).join('\n');
  const [own] = await sql`select active from wording where key = 'summary'`;
  if (own && !own.active) return 0;
  for (const person of people) await tell('summary', person.email, { name: person.name, chapter: chapter.name, when: longDay(meeting.held_on), summary }, { href: '/dashboard', once: `summary:${meeting.id}:${person.id}` });
  return people.length;
}
