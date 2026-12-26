import { Card, Empty, PageHead } from '@/components/app/Bits';
import { load } from '@/lib/app/api';
import { day } from '@/lib/app/format';

export const metadata = { title: 'News' };

export default async function NewsPage() {
  const rows = await load('/news');
  return <><PageHead title="News" />{rows.length ? rows.map(row => <Card key={row.id} title={row.title}><p className="said">{row.body}</p><small>{[row.chapter ?? 'Vmitr', day(row.published_on)].join(', ')}</small></Card>) : <Card><Empty>No news yet.</Empty></Card>}</>;
}
