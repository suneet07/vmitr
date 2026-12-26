import Link from 'next/link';
import { Card, Empty, News, PageHead, Tag } from '@/components/app/Bits';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { plural, time, weekdays } from '@/lib/app/format';

export const metadata = { title: 'Manage chapters' };

export default async function Chapters({ searchParams }) {
  await requireAdmin();
  const rows = await sql`select c.*, (select count(*)::int from members where chapter_id = c.id and status = 'active') as members from chapters c order by c.active desc, c.name`;
  return (
    <>
      <PageHead title="Chapters"><Link className="btn" href="/dashboard/admin/chapters/new">Create a chapter</Link></PageHead>
      <News done={(await searchParams).done} />
      <Card>{rows.length ? <ul className="list">{rows.map(row => (
        <li key={row.id}><div className="who"><h3>{row.name}</h3><p>{weekdays[row.meeting_day]}s, {time(row.meeting_time)}, {row.venue}</p></div><span className="quiet">{plural(row.members, 'member')}</span>{!row.active && <Tag>Closed</Tag>}
          <Link className="btn plain small" href={`/dashboard/admin/chapters/${row.id}`}>Edit</Link><Link className="btn small" href={`/dashboard/chapter/${row.slug}`}>Open</Link></li>
      ))}</ul> : <Empty>No chapters yet. Create the first one, then add its members.</Empty>}</Card>
    </>
  );
}
