import { PageHead } from '@/components/app/Bits';
import NewsEditor from '@/components/app/NewsEditor';
import { load } from '@/lib/app/api';

export const metadata = { title: 'News for everyone' };

export default async function AdminNews() {
  const { rows } = await load('/admin/news');
  return <><PageHead title="News for every chapter" /><NewsEditor rows={rows} /></>;
}
