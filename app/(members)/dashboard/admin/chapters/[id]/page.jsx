import { notFound } from 'next/navigation';
import ChapterForm from '@/components/app/ChapterForm';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Edit a chapter' };

export default async function EditChapter({ params }) {
  await requireAdmin();
  const { id } = await params;
  const [chapter] = isId(id) ? await sql`select * from chapters where id = ${id}` : [];
  if (!chapter) notFound();
  return <ChapterForm chapter={chapter} />;
}
