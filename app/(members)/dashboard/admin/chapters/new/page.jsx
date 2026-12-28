import ChapterForm from '@/components/app/ChapterForm';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Create a chapter' };

export default async function NewChapter() {
  return <ChapterForm {...await load('/admin/chapters/options')} />;
}
