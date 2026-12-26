import ChapterForm from '@/components/app/ChapterForm';
import { requireAdmin } from '@/lib/app/auth';

export const metadata = { title: 'Create a chapter' };

export default async function NewChapter() {
  await requireAdmin();
  return <ChapterForm />;
}
