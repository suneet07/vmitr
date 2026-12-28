import Link from 'next/link';
import { Card, Empty, PageHead } from '@/components/app/Bits';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';
import { moment } from '@/lib/app/format';

export const metadata = { title: 'Activity' };


export default async function Activity({ searchParams }) {
  const { page, more, rows } = await load('/admin/activity', await searchParams);
  return (
    <>
      <PageHead title="Who changed what" />
      <Card>
        {rows.length ? <Table><thead><tr><th>When</th><th>Who</th><th>What</th><th>Chapter</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td style={{ whiteSpace: 'nowrap' }}>{moment(row.at)}</td><td>{row.name}</td><td>{row.what}</td><td>{row.chapter ?? '–'}</td></tr>)}</tbody></Table> : <Empty>Nothing yet.</Empty>}
        <p className="buttons" style={{ marginTop: 16 }}>{page > 1 && <Link className="btn plain small" href={`/dashboard/admin/activity?page=${page - 1}`}>Newer</Link>}{more && <Link className="btn plain small" href={`/dashboard/admin/activity?page=${page + 1}`}>Older</Link>}</p>
      </Card>
    </>
  );
}
