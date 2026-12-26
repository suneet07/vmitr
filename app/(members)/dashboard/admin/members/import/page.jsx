import { Card, Empty, PageHead } from '@/components/app/Bits';
import Import from '@/components/app/Import';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';

export const metadata = { title: 'Import members' };

export default async function ImportPage() {
  await requireAdmin();
  const chapters = await sql`select id, name from chapters where active order by name`;
  return <><PageHead title="Import members" /><Card>{chapters.length ? <Import chapters={[...chapters]} /> : <Empty href="/dashboard/admin/chapters/new" label="Create a chapter">Members are added to a chapter, so create one first.</Empty>}</Card></>;
}
