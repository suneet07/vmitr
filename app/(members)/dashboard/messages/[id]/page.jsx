import { sendMessage } from '../../../actions/network';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { at, load } from '@/lib/app/api';
import { requireMember } from '@/lib/app/auth';
import { moment } from '@/lib/app/format';

export const metadata = { title: 'Message' };

export default async function Talk({ params }) {
  const { id } = await params;
  const [me, { other, rows }] = await Promise.all([requireMember(), load(at`/messages/${id}`)]);
  return (
    <>
      <PageHead title={other.name} />
      {other.status === 'active' && <Card><Form action={sendMessage} submit="Send" clear quiet><input type="hidden" name="to" value={id} /><Field label="Your message" wide><textarea name="body" required maxLength={3000} /></Field></Form></Card>}
      <Card>{rows.length ? <ol className="bubbles">{rows.map(row => <li key={row.id} data-mine={row.from_id === me.id || undefined}><p className="said">{row.body}</p><small>{row.from_id === me.id ? 'You' : other.name}, {moment(row.at)}</small></li>)}</ol> : <Empty>Nothing here yet.</Empty>}</Card>
    </>
  );
}
