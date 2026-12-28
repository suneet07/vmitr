import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import { at, load } from '@/lib/app/api';
import { day, longDay, plural, today } from '@/lib/app/format';

export const metadata = { title: 'Chapter meetings' };

export default async function ChapterMeetings({ params }) {
  const { slug } = await params;
  const { rows } = await load(at`/chapters/${slug}/meetings`);
  const now = today();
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
