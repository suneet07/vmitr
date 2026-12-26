import Link from 'next/link';
import { Card, Empty, PageHead, Reach } from '@/components/app/Bits';
import Overview, { PeriodPick } from '@/components/app/Overview';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { longDay, plural, time } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';
import { readPeriod } from '@/lib/app/stats';

export const metadata = { title: 'Chapter' };

export default async function Chapter({ params, searchParams }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug);
  const period = readPeriod((await searchParams).period ?? 'month');
  await planMeetings(chapter.id);
  const base = `/dashboard/chapter/${slug}`;
  const [[late], [next], quiet] = await Promise.all([
    sql`select id, held_on from meetings where chapter_id = ${chapter.id} and status = 'planned' and held_on < india_today() order by held_on limit 1`,
    sql`select m.*, (select count(*)::int from visitors where meeting_id = m.id and status in ('invited', 'confirmed')) as guests from meetings m where chapter_id = ${chapter.id} and status = 'planned' and held_on >= india_today() order by held_on limit 1`,
    /* Missed two of the last four meetings, or added nothing for 30 days after a first month in the chapter */
    sql`
      with last_four as (select id from meetings where chapter_id = ${chapter.id} and status = 'submitted' order by held_on desc limit 4)
      select * from (
        select m.id, m.name, m.phone,
          (select count(*)::int from attendance a where a.member_id = m.id and a.mark = 'absent' and a.meeting_id in (select id from last_four)) as missed,
          m.joined_on < india_today() - 30
            and not exists (select from referrals where giver_id = m.id and given_on > india_today() - 30)
            and not exists (select from one_to_ones where (member_id = m.id or other_id = m.id) and met_on > india_today() - 30) as idle
        from members m where m.chapter_id = ${chapter.id} and m.status = 'active') x
      where missed >= 2 or idle order by missed desc, name limit 12`,
  ]);
  const step = late
    ? { big: longDay(late.held_on), text: 'This meeting has not been submitted yet.', href: `${base}/meetings/${late.id}`, label: 'Finish the meeting' }
    : next
      ? { big: longDay(next.held_on), text: `${time(next.start_time)}, ${next.venue}. ${plural(next.guests, 'visitor')} expected.`, href: `${base}/meetings/${next.id}`, label: 'Open the meeting' }
      : { big: 'No meeting', text: 'No meeting is planned.', href: `${base}/meetings`, label: 'See meetings' };
  return (
    <>
      <PageHead title={chapter.name}><PeriodPick base={base} period={period} /></PageHead>
      <Overview who={{ chapter: chapter.id }} period={period} titles={{ referrals: 'Referrals in the chapter', visitors: 'Visitors who came' }} next={<><span>Next step</span><p className="big">{step.big}</p><p>{step.text}</p><Link className="btn" href={step.href}>{step.label}</Link></>} />
      <Card title="Members who need a call">
        {quiet.length ? <ul className="list">{quiet.map(person => <li key={person.id}><div className="who"><h3>{person.name}</h3><p>{[person.missed >= 2 && `Missed ${person.missed} of the last 4 meetings`, person.idle && 'No referral or one-to-one in 30 days'].filter(Boolean).join(' · ')}</p></div><Reach phone={person.phone} name={person.name} /></li>)}</ul> : <Empty>Everyone is taking part.</Empty>}
      </Card>
    </>
  );
}
