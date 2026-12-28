import { Card, PageHead } from '@/components/app/Bits';
import { AddPaper, Papers } from '@/components/app/Library';
import { at, load } from '@/lib/app/api';

export const metadata = { title: 'Chapter library' };

export default async function ChapterLibrary({ params }) {
  const { slug } = await params;
  const { rows } = await load(at`/chapters/${slug}/library`);
  return <><PageHead title="Library" /><Card title="From this chapter"><Papers rows={rows} chapter={slug} editing /></Card><AddPaper chapter={slug} /></>;
}
