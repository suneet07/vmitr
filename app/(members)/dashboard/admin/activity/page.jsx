import Link from 'next/link';
import { Card, Empty, PageHead } from '@/components/app/Bits';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { moment } from '@/lib/app/format';

export const metadata = { title: 'Activity' };

const size = 100;

export default async function Activity({ searchParams }) {
  await requireAdmin();
  const page = Math.min(Math.max(1, Number.parseInt((await searchParams).page, 10) || 1), 10000);
  const rows = await sql`select a.*, m.name, c.name as chapter from activity a left join members m on m.id = a.member_id left join chapters c on c.id = a.chapter_id order by a.at desc, a.id desc limit ${size + 1} offset ${(page - 1) * size}`;
  return (
    <>
      <PageHead title="Who changed what" />
      <Card>
        {rows.length ? <div className="table"><table><thead><tr><th>When</th><th>Who</th><th>What</th><th>Chapter</th></tr></thead><tbody>{rows.slice(0, size).map(row => <tr key={row.id}><td style={{ whiteSpace: 'nowrap' }}>{moment(row.at)}</td><td>{row.name}</td><td>{row.what}</td><td>{row.chapter ?? '–'}</td></tr>)}</tbody></table></div> : <Empty>Nothing yet.</Empty>}
        <p className="buttons" style={{ marginTop: 16 }}>{page > 1 && <Link className="btn plain small" href={`/dashboard/admin/activity?page=${page - 1}`}>Newer</Link>}{rows.length > size && <Link className="btn plain small" href={`/dashboard/admin/activity?page=${page + 1}`}>Older</Link>}</p>
      </Card>
    </>
  );
}
