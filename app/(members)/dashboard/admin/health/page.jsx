import Health from '@/components/app/Health';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Chapter health' };

export default async function ChapterHealth() {
  return <Health chapters={(await load('/oversight')).chapters} />;
}
