import { Card, Empty, PageHead, Reach } from '@/components/app/Bits';
import Overview, { PeriodPick } from '@/components/app/Overview';
import { at, load } from '@/lib/app/api';
import { accessTo } from '@/lib/app/auth';
import { longDay, plural, time } from '@/lib/app/format';

export const metadata = { title: 'Chapter' };

export default async function Chapter({ params, searchParams }) {
  const { slug } = await params;
  const [access, { chapter, period, periods, overview, late, next, quiet }] = await Promise.all([
    accessTo(slug), load(at`/chapters/${slug}/dashboard`, { period: (await searchParams).period }),
  ]);
  const base = `/dashboard/chapter/${slug}`;
  const runs = access.jobs.includes('meetings') && !access.view_only;
  const step = late
    ? { big: `Meeting of ${longDay(late.held_on)}`, text: runs ? 'It has not been submitted yet.' : 'It has not been submitted yet. The meeting lead finishes it.', href: `${base}/meetings/${late.id}`, label: runs ? 'Finish the meeting' : 'See the meeting' }
    : next
      ? { big: `Next meeting: ${longDay(next.held_on)}`, text: `${time(next.start_time)}, ${next.venue}. ${plural(next.guests, 'visitor')} expected.`, href: `${base}/meetings/${next.id}`, label: 'Open the meeting' }
      : { big: 'No meeting', text: 'No meeting is planned.', href: `${base}/meetings`, label: 'See meetings' };
  return (
    <>
      <PageHead title={chapter.name}><PeriodPick base={base} period={period} periods={periods} /></PageHead>
      <Overview numbers={overview} period={period} titles={{ referrals: 'Referrals given', visitors: 'Visitors who came' }} step={step} />
      <Card title="Members who need a call">
        {quiet.length ? <ul className="list">{quiet.map(person => <li key={person.id}><div className="who"><h3>{person.name}</h3><p>{[person.missed >= 2 && `Missed ${person.missed} of the last 4 meetings`, person.idle && 'No referral or one-to-one in 30 days'].filter(Boolean).join(' · ')}</p></div><Reach phone={person.phone} name={person.name} /></li>)}</ul> : <Empty>Everyone is taking part.</Empty>}
      </Card>
    </>
  );
}
