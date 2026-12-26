import Link from 'next/link';
import { Card, Empty, News, PageHead } from '@/components/app/Bits';
import { load } from '@/lib/app/api';
import { requireChapterMember } from '@/lib/app/auth';
import { day } from '@/lib/app/format';

export const metadata = { title: 'One-to-ones' };

export default async function OneToOnes({ searchParams }) {
  const { done } = await searchParams;
  const [me, rows] = await Promise.all([requireChapterMember(), load('/one-to-ones')]);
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
