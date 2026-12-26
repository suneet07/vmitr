import Link from 'next/link';
import { News, PageHead } from '@/components/app/Bits';
import Overview, { PeriodPick } from '@/components/app/Overview';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { longDay, plural, time } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';
import { readPeriod } from '@/lib/app/stats';

export const metadata = { title: 'Home' };

/* The most useful thing to do now, in order: answer referrals, meet someone, go to the meeting */
async function nextStep(me) {
  await planMeetings(me.chapter_id);
  const [[waiting], [recent], [meeting]] = await Promise.all([
    sql`select count(*)::int as count, (count(*) filter (where status_at < now() - interval '7 days'))::int as old from referrals where receiver_id = ${me.id} and status in ('new', 'no_reply')`,
    sql`select count(*)::int as count from one_to_ones where (member_id = ${me.id} or other_id = ${me.id}) and met_on > india_today() - 30`,
    sql`select held_on, start_time, venue from meetings where chapter_id = ${me.chapter_id} and status = 'planned' and held_on >= india_today() order by held_on limit 1`,
  ]);
  const when = meeting && `Next meeting: ${longDay(meeting.held_on)}, ${time(meeting.start_time)}, ${meeting.venue}`;
  if (waiting.count) return { big: `${waiting.count} waiting`, text: waiting.old ? `${plural(waiting.old, 'referral has', 'referrals have')} had no reply for a week.` : 'Call the people your chapter has introduced to you.', when, href: '/dashboard/referrals', label: 'See referrals' };
  if (!recent.count) return { big: 'Meet someone', text: 'You have had no one-to-one in the last 30 days.', when, href: '/dashboard/members', label: 'Choose a member' };
  return meeting
    ? { big: longDay(meeting.held_on), text: `${time(meeting.start_time)}, ${meeting.venue}`, href: '/dashboard/visitors', label: 'Invite a visitor' }
    : { big: 'All done', text: 'Nothing is waiting for you.', href: '/dashboard/add', label: 'Add an entry' };
}

export default async function Home({ searchParams }) {
  const me = await requireChapterMember();
  const { period: chosen, done } = await searchParams;
  const period = readPeriod(chosen ?? 'month');
  const step = await nextStep(me);
  return (
    <>
      <PageHead title={`Hello, ${me.name.split(' ')[0]}`}>
        <PeriodPick base="/dashboard" period={period} />
        <Link className="btn" href="/dashboard/add">Add an entry</Link>
      </PageHead>
      <News done={done} />
      <Overview who={{ member: me.id }} period={period} next={<><span>Next step</span><p className="big">{step.big}</p><p>{step.text}</p>{step.when && <p>{step.when}</p>}<Link className="btn" href={step.href}>{step.label}</Link></>} />
    </>
  );
}
