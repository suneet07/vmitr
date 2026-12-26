import { saveCategory } from '../../../actions/admin';
import { Card, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { plural } from '@/lib/app/format';

export const metadata = { title: 'Categories' };

export default async function Categories() {
  await requireAdmin();
  const rows = await sql`select k.*, (select count(*)::int from members where category_id = k.id and status <> 'left') as members from categories k order by k.active desc, k.name`;
  return (
    <>
      <PageHead title="Business categories" />
      <Card title="Add a category"><Form action={saveCategory} submit="Add" clear><Field label="Name"><input name="name" required maxLength={80} /></Field><Field label="Related group (optional)" hint="Businesses in one group help each other, such as Homes and offices."><input name="family" maxLength={60} list="families" /></Field></Form><datalist id="families">{[...new Set(rows.map(row => row.family).filter(Boolean))].map(name => <option key={name} value={name} />)}</datalist></Card>
      <Card title={plural(rows.length, 'category', 'categories')}>
        <ul className="list">{rows.map(row => (
          <li key={row.id}><div className="who"><h3>{row.name}</h3><p>{[plural(row.members, 'member'), row.family].filter(Boolean).join(' · ')}{!row.active && ' · Hidden from new choices'}</p></div>
            <details><summary className="text-link">Edit</summary><Form action={saveCategory} submit="Save" tone="small"><input type="hidden" name="id" value={row.id} /><Field label="Name"><input name="name" required maxLength={80} defaultValue={row.name} /></Field><Field label="Related group"><input name="family" maxLength={60} list="families" defaultValue={row.family} /></Field><label className="tick wide"><input type="checkbox" name="active" value="yes" defaultChecked={row.active} />Can be chosen</label></Form></details></li>
        ))}</ul>
      </Card>
    </>
  );
}
