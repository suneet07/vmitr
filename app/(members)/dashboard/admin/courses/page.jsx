import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import CourseForm from '@/components/app/CourseForm';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { jobNames, plural } from '@/lib/app/format';

export const metadata = { title: 'Training courses' };

export default async function Courses() {
  await requireAdmin();
  const rows = await sql`
    select c.*, (select count(*)::int from lessons where course_id = c.id) as lessons,
      (select count(*)::int from (select d.member_id from lessons l join lessons_done d on d.lesson_id = l.id where l.course_id = c.id group by d.member_id having count(*) = (select count(*) from lessons where course_id = c.id)) x) as finished
    from courses c order by c.active desc, c.title`;
  return (
    <>
      <PageHead title="Training courses" />
      <Card title="Add a course"><CourseForm /></Card>
      <Card title="All courses">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3><Link href={`/dashboard/admin/courses/${row.id}`}>{row.title}</Link></h3><p>{[plural(row.lessons, 'lesson'), row.job && `For: ${jobNames[row.job]}`, `${plural(row.finished, 'member')} finished it`].filter(Boolean).join(' · ')}</p></div>{!row.active ? <Tag>Hidden</Tag> : !row.lessons && <Tag kind="waiting">Needs a lesson</Tag>}</li>)}</ul> : <Empty>No courses yet.</Empty>}</Card>
    </>
  );
}
