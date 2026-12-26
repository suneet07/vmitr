import { Card, Empty, PageHead } from '@/components/app/Bits';
import Import from '@/components/app/Import';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Import members' };

export default async function ImportPage() {
  const { chapters } = await load('/admin/members/import');
  return <><PageHead title="Import members" /><Card>{chapters.length ? <Import chapters={chapters} /> : <Empty href="/dashboard/admin/chapters/new" label="Create a chapter">Members are added to a chapter, so create one first.</Empty>}</Card></>;
}
