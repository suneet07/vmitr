import ChapterForm from '@/components/app/ChapterForm';
import { at, load } from '@/lib/app/api';

export const metadata = { title: 'Edit a chapter' };

export default async function EditChapter({ params }) {
  const { id } = await params;
  return <ChapterForm chapter={await load(at`/admin/chapters/${id}`)} />;
}
