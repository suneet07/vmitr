import Link from 'next/link';
import { Card, Empty, Face, PageHead, Tag } from '@/components/app/Bits';
import { load } from '@/lib/app/api';
import { moment } from '@/lib/app/format';

export const metadata = { title: 'Messages' };

export default async function Messages() {
  const rows = await load('/messages');
  return (
    <>
      <PageHead title="Messages"><Link className="btn" href="/dashboard/members">Write to a member</Link></PageHead>
      <Card>{rows.length ? <ul className="list">{rows.map(row => <li key={row.other}><Face person={row} /><div className="who"><h3><Link href={`/dashboard/messages/${row.other}`}>{row.name}</Link></h3><p className="short">{row.mine && 'You: '}{row.body}</p></div>{row.unread > 0 && <Tag kind="new">{row.unread} new</Tag>}<small>{moment(row.at)}</small></li>)}</ul> : <Empty>No messages yet. Open a member’s page to write to them.</Empty>}</Card>
    </>
  );
}
