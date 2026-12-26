import Link from 'next/link';
import { Card, Empty, News, PageHead } from '@/components/app/Bits';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day } from '@/lib/app/format';

export const metadata = { title: 'One-to-ones' };

export default async function OneToOnes({ searchParams }) {
  const me = await requireChapterMember();
  const { done } = await searchParams;
  const rows = await sql`
    select o.*, m.name as other from one_to_ones o join members m on m.id = case when o.member_id = ${me.id} then o.other_id else o.member_id end
    where o.member_id = ${me.id} or o.other_id = ${me.id} order by o.met_on desc limit 200`;
  return (
    <>
      <PageHead title="One-to-ones"><Link className="btn" href="/dashboard/add/one-to-one">Record a one-to-one</Link></PageHead>
      <News done={done} />
      <Card>
        {rows.length ? (
          <ul className="list">{rows.map(row => (
            <li key={row.id}>
              <div className="who"><h3>{row.other}</h3><p>{[day(row.met_on), row.place, row.invited_by === me.id ? 'You invited' : 'They invited'].filter(Boolean).join(' · ')}</p>{row.notes && <p>{row.notes}</p>}</div>
              {row.member_id === me.id && !row.meeting_id && <Link className="btn plain small" href={`/dashboard/add/one-to-one?id=${row.id}`}>Change</Link>}
            </li>
          ))}</ul>
        ) : <Empty href="/dashboard/members" label="Choose a member to meet">Meeting members one by one is how they learn who to send you.</Empty>}
      </Card>
    </>
  );
}
