import Link from 'next/link';
import { Card, Empty, News, PageHead, Tabs, Tag } from '@/components/app/Bits';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { businessKind, day, rupees } from '@/lib/app/format';

export const metadata = { title: 'Business' };

export default async function Business({ searchParams }) {
  const me = await requireChapterMember();
  const { view, done } = await searchParams;
  const thanks = view === 'thanks';
  /* The member who gave the introduction sees the thanks, never the amount */
  const rows = thanks
    ? await sql`select b.id, b.kind, b.received_on, m.name as other from business b join members m on m.id = b.member_id where b.giver_id = ${me.id} order by b.received_on desc limit 200`
    : await sql`select b.*, coalesce(m.name, b.giver_name) as other, r.contact_name from business b left join members m on m.id = b.giver_id left join referrals r on r.id = b.referral_id where b.member_id = ${me.id} order by b.received_on desc limit 200`;
  return (
    <>
      <PageHead title="Business"><Link className="btn" href="/dashboard/add/business">Record business</Link></PageHead>
      <News done={done} />
      <Tabs items={[{ href: '/dashboard/business', label: 'Received by you', on: !thanks }, { href: '/dashboard/business?view=thanks', label: 'Thanks to you', on: thanks }]} />
      <Card>
        {rows.length ? (
          <div className="table"><table>
            <thead><tr><th>Date</th><th>{thanks ? 'Member' : 'Thanks to'}</th><th>Kind</th>{!thanks && <><th className="num">Amount</th><th><span className="unseen">Change</span></th></>}</tr></thead>
            <tbody>{rows.map(row => (
              <tr key={row.id}>
                <td>{day(row.received_on)}</td><td>{row.other}{row.contact_name && <><br /><small>{row.contact_name}</small></>}</td><td><Tag>{businessKind[row.kind]}</Tag></td>
                {!thanks && <><td className="num">{rupees(row.amount)}</td><td className="num">{row.meeting_id ? <small>Closed</small> : <Link href={`/dashboard/add/business?id=${row.id}`}>Change</Link>}</td></>}
              </tr>
            ))}</tbody>
          </table></div>
        ) : thanks
          ? <Empty href="/dashboard/add/referral" label="Give a referral">When your referral brings a member work, their thanks appear here.</Empty>
          : <Empty href="/dashboard/add/business" label="Record business">Record the work that came through your chapter. Only you can see the amounts.</Empty>}
      </Card>
    </>
  );
}
