import Link from 'next/link';
import { Card, Empty, News, PageHead, Tag } from '@/components/app/Bits';
import { load } from '@/lib/app/api';
import { plural, stageNames, time, weekdays } from '@/lib/app/format';

export const metadata = { title: 'Manage chapters' };

export default async function Chapters({ searchParams }) {
  const rows = await load('/admin/chapters');
  return (
    <>
      <PageHead title="Chapters"><Link className="btn" href="/dashboard/admin/chapters/new">Create a chapter</Link></PageHead>
      <News done={(await searchParams).done} />
      <Card>{rows.length ? <ul className="list">{rows.map(row => (
        <li key={row.id}><div className="who"><h3>{row.name}</h3><p>{weekdays[row.meeting_day]}s, {time(row.meeting_time)}, {row.venue}</p></div><span className="quiet">{plural(row.members, 'member')}</span>{!row.active ? <Tag>Closed</Tag> : row.stage !== 'running' && <Tag kind="waiting">{stageNames[row.stage]}</Tag>}
          <Link className="btn plain small" href={`/dashboard/admin/chapters/${row.id}`}>Edit</Link><Link className="btn small" href={`/dashboard/chapter/${row.slug}`}>Open</Link></li>
      ))}</ul> : <Empty>No chapters yet. Create the first one, then add its members.</Empty>}</Card>
    </>
  );
}
