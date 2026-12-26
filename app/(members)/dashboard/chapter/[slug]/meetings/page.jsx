import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, longDay, plural } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';

export const metadata = { title: 'Chapter meetings' };

export default async function ChapterMeetings({ params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug);
  await planMeetings(chapter.id);
  const rows = await sql`
    select m.*, (select count(*)::int from visitors where meeting_id = m.id and status not in ('missed')) as guests,
      (select count(*)::int from attendance where meeting_id = m.id) as marked, (select count(*)::int from attendance where meeting_id = m.id and mark in ('present', 'late', 'substitute')) as came
    from meetings m where chapter_id = ${chapter.id} order by held_on desc limit 60`;
  const now = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const groups = [['Coming up', rows.filter(row => row.held_on >= now && row.status !== 'submitted').reverse()], ['Earlier', rows.filter(row => row.held_on < now || row.status === 'submitted')]];
  return (
    <>
      <PageHead title="Weekly meetings" />
      {groups.map(([title, items]) => (
        <Card key={title} title={title}>
          {items.length ? <ul className="list">{items.map(row => (
            <li key={row.id}>
              <div className="who"><h3>{longDay(row.held_on)}</h3><p>{row.status === 'submitted' ? `${row.came} of ${row.marked} came or sent someone · ${plural(row.guests, 'visitor')}` : `${day(row.held_on)} · ${plural(row.guests, 'visitor')}`}</p></div>
              <Tag kind={row.status === 'planned' && row.held_on < now ? 'waiting' : row.status}>{{ submitted: 'Submitted', holiday: 'Holiday', planned: row.held_on < now ? 'Not submitted' : row.marked ? 'Started' : 'Planned' }[row.status]}</Tag>
              <Link className="btn plain small" href={`/dashboard/chapter/${slug}/meetings/${row.id}`}>Open</Link>
            </li>
          ))}</ul> : <Empty>{title === 'Earlier' ? 'No meetings yet.' : 'No meetings are planned.'}</Empty>}
        </Card>
      ))}
    </>
  );
}
