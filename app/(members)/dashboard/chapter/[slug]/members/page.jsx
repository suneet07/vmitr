import Link from 'next/link';
import { Card, Empty, Face, PageHead, Reach, Tabs, Tag } from '@/components/app/Bits';
import { at, load } from '@/lib/app/api';
import { day, jobNames, memberStatus, today } from '@/lib/app/format';

export const metadata = { title: 'Chapter members' };

export default async function ChapterMembers({ params, searchParams }) {
  const { slug } = await params;
  const { show } = await searchParams;
  const due = show === 'renewals';
  const { rows } = await load(at`/chapters/${slug}/members`, { show });
  const base = `/dashboard/chapter/${slug}/members`;
  return (
    <>
      <PageHead title="Chapter members" />
      <Tabs items={[{ href: base, label: 'Everyone', on: !due }, { href: `${base}?show=renewals`, label: 'Renewal due in 60 days', on: due }]} />
      <Card>
        {rows.length ? <ul className="list">{rows.map(row => (
          <li key={row.id}>
            <Face person={row} />
            <div className="who"><h3>{row.status === 'active' ? <Link href={`/dashboard/members/${row.id}`}>{row.name}</Link> : row.name}</h3><p>{[row.company, row.category, ...row.jobs.map(job => jobNames[job])].filter(Boolean).join(' · ')}</p></div>
            {row.renews_on && <span className="quiet">{row.renews_on < today() ? 'Renewal was due' : 'Renews'} {day(row.renews_on)}</span>}
            <Tag kind={row.status}>{memberStatus[row.status]}</Tag><Reach phone={row.phone} name={row.name} />
          </li>
        ))}</ul> : <Empty>{due ? 'No renewals are due soon.' : 'This chapter has no members yet. Vmitr admins can add them.'}</Empty>}
      </Card>
    </>
  );
}
