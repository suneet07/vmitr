import Link from 'next/link';
import { saveRegion } from '../../../actions/care';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Regions' };

export default async function Regions() {
  const rows = await load('/admin/regions');
  return (
    <>
      <PageHead title="Regions" />
      <p className="quiet" style={{ marginBottom: 16 }}>Choose a chapter’s region on <Link className="text-link" href="/dashboard/admin/chapters">its own form</Link>, and make someone a regional manager on <Link className="text-link" href="/dashboard/admin/members">their member form</Link>.</p>
      <Card>{rows.length ? <ul className="list">{rows.map(row => (
        <li key={row.id}>
          <div className="who"><h3>{row.name}</h3><p>{row.chapters.length ? row.chapters.join(', ') : 'No chapters yet'}</p><p>{row.managers.length ? `Managed by ${row.managers.join(', ')}` : 'No regional manager yet'}</p></div>
          <details><summary className="text-link">Edit</summary>
            <Form action={saveRegion}><input type="hidden" name="id" value={row.id} /><Field label="Name" wide><input name="name" required maxLength={80} defaultValue={row.name} /></Field><div className="buttons"><button className="btn small">Save</button>{!row.chapters.length && <button className="btn danger small" name="step" value="delete" formNoValidate>Delete</button>}</div></Form>
          </details>
        </li>
      ))}</ul> : <Empty>No regions yet. One is useful once someone looks after several chapters.</Empty>}</Card>
      <Card title="Add a region"><Form action={saveRegion} submit="Add the region" clear><Field label="Name"><input name="name" required maxLength={80} placeholder="For example: Delhi" /></Field></Form></Card>
    </>
  );
}
