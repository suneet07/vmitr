import Link from 'next/link';
import { joinGroup, saveGroup } from '../../actions/network';
import { Card, Empty, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';
import { requireMember } from '@/lib/app/auth';
import { plural } from '@/lib/app/format';

export const metadata = { title: 'Groups' };

export default async function Groups() {
  const [me, rows] = await Promise.all([requireMember(), load('/groups')]);
  return (
    <>
      <PageHead title="Groups" />
      {rows.length ? <div className="people">{rows.map(row => (
        <article className="card" key={row.id}>
          <div><h2>{row.state === 'in' || me.is_admin ? <Link href={`/dashboard/groups/${row.id}`}>{row.name}</Link> : row.name}</h2><p className="quiet">{plural(row.people, 'member')} · {row.is_open ? 'Open to everyone' : 'By invitation'}</p></div>
          {row.about && <p>{row.about}</p>}
          <div className="buttons" style={{ marginTop: 'auto' }}>
            {row.state === 'in' ? <Link className="btn plain small" href={`/dashboard/groups/${row.id}`}>Open</Link> : row.state === 'asked' ? <Tag kind="waiting">Waiting for the owner</Tag>
              : <Form action={joinGroup} className="buttons" submit={row.state === 'invited' ? 'Accept the invitation' : row.is_open ? 'Join' : 'Ask to join'} tone="small" quiet><input type="hidden" name="id" value={row.id} /></Form>}
          </div>
        </article>
      ))}</div> : <Card><Empty>There are no groups yet. Start the first one below.</Empty></Card>}
      <Card title="Start a group"><GroupForm /></Card>
    </>
  );
}

const GroupForm = () => (
  <Form action={saveGroup} submit="Start the group">
    <Field label="Name"><input name="name" required maxLength={80} /></Field>
    <fieldset><legend>Who can join?</legend><div className="choices"><label><input type="radio" name="is_open" value="yes" defaultChecked />Everyone</label><label><input type="radio" name="is_open" value="no" />People I accept</label></div></fieldset>
    <Field label="What is it about?" wide><textarea name="about" maxLength={500} /></Field>
  </Form>
);
