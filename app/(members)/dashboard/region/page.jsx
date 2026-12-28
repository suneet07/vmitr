import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import { waitingIn } from '@/components/app/Health';
import Overview, { PeriodPick } from '@/components/app/Overview';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';
import { day, healthNames, number, plural, stageNames } from '@/lib/app/format';

export const metadata = { title: 'Your chapters' };

/* The home page of a regional manager or chapter adviser */
export default async function Region({ searchParams }) {
  const { period, periods, manages, regions, overview, chapters } = await load('/oversight', { period: (await searchParams).period });
  const title = manages && regions.length ? regions.join(', ') : 'Your chapters';
  if (!chapters.length) return <><PageHead title={title} /><Card><Empty>No chapters are with you yet. A Vmitr admin can add them.</Empty></Card></>;

  const applications = chapters.reduce((sum, row) => sum + row.waiting.applications, 0);
  const late = chapters.find(row => row.waiting.late_meetings);
  const weakest = chapters.toSorted((a, b) => a.health.score - b.health.score)[0];
  const step = applications
    ? { big: `${plural(applications, 'application')} to decide`, text: 'You make the final decision after the chapter’s recommendation.', href: '/dashboard/region/applications', label: 'Look at them' }
    : late
      ? { big: `${late.name} has not submitted a meeting`, text: 'Ask the meeting lead to finish it.', href: `/dashboard/chapter/${late.slug}/meetings`, label: 'See its meetings' }
      : { big: `${weakest.name} needs you most`, text: weakest.health.next?.advice ?? 'Every part of its health score is full.', href: '/dashboard/region/health', label: 'See the health scores' };
  return (
    <>
      <PageHead title={title}><PeriodPick base="/dashboard/region" period={period} periods={periods} /></PageHead>
      <Overview numbers={overview} period={period} titles={{ referrals: 'Referrals given', visitors: 'Visitors who came' }} step={step} />
      <Card title="Chapters">
        <Table><thead><tr><th>Chapter</th><th>Health</th><th className="num">Members</th><th className="num">Referrals</th><th className="num">Visitors</th><th className="num">Attendance</th><th>Waiting</th></tr></thead>
          <tbody>{chapters.map(row => (
            <tr key={row.id}><td><Link href={`/dashboard/chapter/${row.slug}`}>{row.name}</Link>{row.stage !== 'running' && <><br /><small>{stageNames[row.stage]}{row.starts_on && `, starts ${day(row.starts_on)}`}</small></>}</td>
              <td><Tag kind={row.health.level}>{row.health.score} · {healthNames[row.health.level]}</Tag></td><td className="num">{number(row.members)}</td><td className="num">{number(row.referrals)}</td><td className="num">{number(row.visitors)}</td><td className="num">{row.attendance === null ? '–' : `${row.attendance}%`}</td><td>{waitingIn(row.waiting) || '–'}</td></tr>
          ))}</tbody></Table>
      </Card>
    </>
  );
}
