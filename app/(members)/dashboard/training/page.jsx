import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import { load } from '@/lib/app/api';
import { day, jobNames, plural, today } from '@/lib/app/format';

export const metadata = { title: 'Training' };

export default async function Training() {
  const rows = await load('/courses');
  return (
    <>
      <PageHead title="Training" />
      {rows.length ? <div className="people">{rows.map(row => (
        <Link className="card" key={row.id} href={`/dashboard/training/${row.id}`}><h2>{row.title}</h2>{row.about && <p className="quiet">{row.about}</p>}<p className="quiet">{plural(row.lessons, 'lesson')} · {plural(row.hours, 'learning hour')}</p><p style={{ marginTop: 'auto' }}>{row.done === row.lessons ? <Tag kind="won">Finished</Tag> : row.due_on ? <Tag kind={row.due_on < today() ? 'late' : 'waiting'}>Finish by {day(row.due_on)}</Tag> : row.done ? <Tag>{row.done} of {row.lessons} done</Tag> : row.job ? <Tag kind="waiting">For: {jobNames[row.job] ?? 'leaders'}</Tag> : null}</p></Link>
      ))}</div> : <Card><Empty>No courses yet.</Empty></Card>}
    </>
  );
}
