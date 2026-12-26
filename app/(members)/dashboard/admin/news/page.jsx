import { PageHead } from '@/components/app/Bits';
import NewsEditor from '@/components/app/NewsEditor';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';

export const metadata = { title: 'News for everyone' };

export default async function AdminNews() {
  await requireAdmin();
  return <><PageHead title="News for every chapter" /><NewsEditor rows={await sql`select * from news where chapter_id is null order by published_on desc, title limit 100`} /></>;
}
