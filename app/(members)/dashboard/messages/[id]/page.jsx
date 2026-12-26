import { notFound } from 'next/navigation';
import { sendMessage } from '../../../actions/network';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { moment } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Message' };

export default async function Talk({ params }) {
  const me = await requireMember();
  const { id } = await params;
  const [other] = isId(id) && id !== me.id ? await sql`select id, name, status from members where id = ${id}` : [];
  if (!other) notFound();
  await sql`update messages set read_at = now() where from_id = ${id} and to_id = ${me.id} and read_at is null`;
  const rows = await sql`select * from messages where (from_id = ${me.id} and to_id = ${id}) or (from_id = ${id} and to_id = ${me.id}) order by at desc limit 200`;
  return (
    <>
      <PageHead title={other.name} />
      {other.status === 'active' && <Card><Form action={sendMessage} submit="Send" clear quiet><input type="hidden" name="to" value={id} /><Field label="Your message" wide><textarea name="body" required maxLength={3000} /></Field></Form></Card>}
      <Card>{rows.length ? <ol className="bubbles">{rows.map(row => <li key={row.id} data-mine={row.from_id === me.id || undefined}><p className="said">{row.body}</p><small>{row.from_id === me.id ? 'You' : other.name}, {moment(row.at)}</small></li>)}</ol> : <Empty>Nothing here yet.</Empty>}</Card>
    </>
  );
}
