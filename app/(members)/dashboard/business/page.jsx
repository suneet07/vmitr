import Link from 'next/link';
import { Card, Empty, News, PageHead, Tabs, Tag } from '@/components/app/Bits';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';
import { businessKind, day, rupees } from '@/lib/app/format';

export const metadata = { title: 'Business' };

export default async function Business({ searchParams }) {
  const { view, done } = await searchParams;
  const thanks = view === 'thanks';
  /* The member who gave the introduction sees the thanks, never the amount */
  const rows = await load('/business', { view });
  return (
    <>
      <PageHead title="Business"><Link className="btn" href="/dashboard/add/business">Record business</Link></PageHead>
      <News done={done} />
      <Tabs items={[{ href: '/dashboard/business', label: 'Received by you', on: !thanks }, { href: '/dashboard/business?view=thanks', label: 'Thanks to you', on: thanks }]} />
      <Card>
        {rows.length ? (
          <Table>
            <thead><tr><th>Date</th><th>{thanks ? 'Member' : 'Thanks to'}</th><th>Kind</th>{!thanks && <><th className="num">Amount</th><th><span className="unseen">Change</span></th></>}</tr></thead>
            <tbody>{rows.map(row => (
              <tr key={row.id}>
                <td>{day(row.received_on)}</td><td>{row.other}{row.contact_name && <><br /><small>{row.contact_name}</small></>}</td><td><Tag>{businessKind[row.kind]}</Tag></td>
                {!thanks && <><td className="num">{rupees(row.amount)}</td><td className="num">{row.meeting_id ? <small>Closed</small> : <Link href={`/dashboard/add/business?id=${row.id}`}>Change</Link>}</td></>}
              </tr>
            ))}</tbody>
          </Table>
        ) : thanks
          ? <Empty href="/dashboard/add/referral" label="Give a referral">When your referral brings a member work, their thanks appear here.</Empty>
          : <Empty href="/dashboard/add/business" label="Record business">Record the work that came through your chapter. Only you can see the amounts.</Empty>}
      </Card>
    </>
  );
}
