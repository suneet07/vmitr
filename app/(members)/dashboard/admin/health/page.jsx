import Health from '@/components/app/Health';
import { load } from '@/lib/app/api';
import { requireAdmin } from '@/lib/app/auth';

export const metadata = { title: 'Chapter health' };

export default async function ChapterHealth() {
  await requireAdmin();
  return <Health chapters={(await load('/oversight')).chapters} />;
}
