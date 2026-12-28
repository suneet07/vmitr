import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import CourseForm from '@/components/app/CourseForm';
import { load } from '@/lib/app/api';
import { jobNames, plural } from '@/lib/app/format';

export const metadata = { title: 'Training courses' };

export default async function Courses() {
  const rows = await load('/admin/courses');
  return (
    <>
      <PageHead title="Training courses" />
      <Card title="Add a course"><CourseForm /></Card>
      <Card title="All courses">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3><Link href={`/dashboard/admin/courses/${row.id}`}>{row.title}</Link></h3><p>{[plural(row.lessons, 'lesson'), row.job && `For: ${jobNames[row.job]}`, `${plural(row.finished, 'member')} finished it`].filter(Boolean).join(' · ')}</p></div>{!row.active ? <Tag>Hidden</Tag> : !row.lessons && <Tag kind="waiting">Needs a lesson</Tag>}</li>)}</ul> : <Empty>No courses yet.</Empty>}</Card>
    </>
  );
}
