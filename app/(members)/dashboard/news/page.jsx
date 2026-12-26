import { Card, Empty, PageHead } from '@/components/app/Bits';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day } from '@/lib/app/format';

export const metadata = { title: 'News' };

export default async function NewsPage() {
  const me = await requireMember();
  const rows = await sql`select n.*, c.name as chapter from news n left join chapters c on c.id = n.chapter_id where n.chapter_id is null or n.chapter_id = ${me.chapter_id} order by n.published_on desc, n.title limit 50`;
  return <><PageHead title="News" />{rows.length ? rows.map(row => <Card key={row.id} title={row.title}><p className="said">{row.body}</p><small>{[row.chapter ?? 'Vmitr', day(row.published_on)].join(', ')}</small></Card>) : <Card><Empty>No news yet.</Empty></Card>}</>;
}
