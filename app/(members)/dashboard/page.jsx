import Link from 'next/link';
import { News, PageHead } from '@/components/app/Bits';
import Overview, { PeriodPick } from '@/components/app/Overview';
import { load } from '@/lib/app/api';
import { requireChapterMember } from '@/lib/app/auth';
import { longDay, plural, time } from '@/lib/app/format';

export const metadata = { title: 'Home' };

/* The most useful thing to do now, in order: answer referrals, meet someone, go to the meeting */
function nextStep({ waiting, one_to_ones: recent, meeting }) {
  const when = meeting && `Next meeting: ${longDay(meeting.held_on)}, ${time(meeting.start_time)}, ${meeting.venue}`;
  if (waiting.count) return { big: `${plural(waiting.count, 'referral')} waiting for you`, text: waiting.old ? `${waiting.old === waiting.count ? (waiting.count === 1 ? 'It has' : 'They have') : plural(waiting.old, 'has', 'have')} had no reply for a week.` : 'Call the people your chapter has introduced to you.', when, href: '/dashboard/referrals', label: 'See referrals' };
  if (!recent) return { big: 'Meet someone', text: 'You have had no one-to-one in the last 30 days.', when, href: '/dashboard/members', label: 'Choose a member' };
  return meeting
    ? { big: `Next meeting: ${longDay(meeting.held_on)}`, text: `${time(meeting.start_time)}, ${meeting.venue}`, href: '/dashboard/visitors', label: 'Invite a visitor' }
    : { big: 'All done', text: 'Nothing is waiting for you.', href: '/dashboard/add', label: 'Add an entry' };
}

export default async function Home({ searchParams }) {
  const me = await requireChapterMember();
  const { period: chosen, done } = await searchParams;
  const home = await load('/dashboard', { period: chosen });
  return (
    <>
      <PageHead title={`Hello, ${me.name.split(' ')[0]}`}>
        <PeriodPick base="/dashboard" period={home.period} periods={home.periods} />
        <Link className="btn" href="/dashboard/add">Add an entry</Link>
      </PageHead>
      <News done={done} />
      <Overview numbers={home.overview} period={home.period} step={nextStep(home)} />
    </>
  );
}
