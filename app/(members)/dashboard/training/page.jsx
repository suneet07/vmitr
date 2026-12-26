import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { jobNames, plural } from '@/lib/app/format';

export const metadata = { title: 'Training' };

export default async function Training() {
  const me = await requireMember();
  const rows = await sql`
    select c.*, count(l.id)::int as lessons, count(d.lesson_id)::int as done from courses c left join lessons l on l.course_id = c.id left join lessons_done d on d.lesson_id = l.id and d.member_id = ${me.id}
    where c.active group by c.id having count(l.id) > 0 order by (c.job = any(${me.jobs})) desc nulls last, c.job nulls first, c.title`;
  return (
    <>
      <PageHead title="Training" />
      {rows.length ? <div className="people">{rows.map(row => (
        <Link className="card" key={row.id} href={`/dashboard/training/${row.id}`}><h2>{row.title}</h2>{row.about && <p className="quiet">{row.about}</p>}<p className="quiet">{plural(row.lessons, 'lesson')} · {plural(row.hours, 'learning hour')}</p><p style={{ marginTop: 'auto' }}>{row.done === row.lessons ? <Tag kind="won">Finished</Tag> : row.done ? <Tag>{row.done} of {row.lessons} done</Tag> : row.job ? <Tag kind="waiting">For: {jobNames[row.job] ?? 'leaders'}</Tag> : null}</p></Link>
      ))}</div> : <Card><Empty>No courses yet.</Empty></Card>}
    </>
  );
}
