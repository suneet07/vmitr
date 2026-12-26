import Link from 'next/link';
import { Card, Empty, Face, PageHead, Tag } from '@/components/app/Bits';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { moment } from '@/lib/app/format';

export const metadata = { title: 'Messages' };

export default async function Messages() {
  const me = await requireMember();
  const rows = await sql`
    select t.*, m.name, m.photo_id, (select count(*)::int from messages where from_id = t.other and to_id = ${me.id} and read_at is null) as unread
    from (select distinct on (other) * from (select case when from_id = ${me.id} then to_id else from_id end as other, body, at, from_id = ${me.id} as mine from messages where from_id = ${me.id} or to_id = ${me.id}) x order by other, at desc) t
    join members m on m.id = t.other order by t.at desc limit 200`;
  return (
    <>
      <PageHead title="Messages"><Link className="btn" href="/dashboard/members">Write to a member</Link></PageHead>
      <Card>{rows.length ? <ul className="list">{rows.map(row => <li key={row.other}><Face person={row} /><div className="who"><h3><Link href={`/dashboard/messages/${row.other}`}>{row.name}</Link></h3><p className="short">{row.mine && 'You: '}{row.body}</p></div>{row.unread > 0 && <Tag kind="new">{row.unread} new</Tag>}<small>{moment(row.at)}</small></li>)}</ul> : <Empty>No messages yet. Open a member’s page to write to them.</Empty>}</Card>
    </>
  );
}
