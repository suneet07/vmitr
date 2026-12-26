import { notFound } from 'next/navigation';
import { joinGroup, manageGroup, removePost, saveGroup, writePost } from '../../../actions/network';
import { Card, Empty, Face, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { moment } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Group' };

export default async function Group({ params }) {
  const me = await requireMember();
  const { id } = await params;
  const [group] = isId(id) ? await sql`select g.*, x.state, coalesce(x.is_owner, false) as mine from groups g left join group_members x on x.group_id = g.id and x.member_id = ${me.id} where g.id = ${id}` : [];
  if (!group || !(group.state === 'in' || me.is_admin)) notFound();
  const [posts, people, others] = await Promise.all([
    sql`select p.*, m.name, m.photo_id from posts p join members m on m.id = p.member_id where p.group_id = ${id} order by p.at desc limit 100`,
    sql`select m.id, m.name, x.state, x.is_owner from group_members x join members m on m.id = x.member_id where x.group_id = ${id} and m.status = 'active' order by x.is_owner desc, x.state, m.name`,
    group.mine ? sql`select m.id, m.name, c.name as chapter from members m left join chapters c on c.id = m.chapter_id where m.status = 'active' and not exists (select from group_members where group_id = ${id} and member_id = m.id) order by m.name` : [],
  ]);
  const hidden = <input type="hidden" name="id" value={id} />;
  const step = (person, value, label) => <Form action={manageGroup} className="buttons" submit={label} tone="plain small" quiet>{hidden}<input type="hidden" name="member" value={person.id} /><input type="hidden" name="step" value={value} /></Form>;
  return (
    <>
      <PageHead title={group.name}>{group.state === 'in' && !group.mine && <Form action={joinGroup} className="buttons" submit="Leave the group" tone="plain" quiet>{hidden}<input type="hidden" name="step" value="leave" /></Form>}</PageHead>
      <div className="grid">
        <div className="stack w8" style={{ alignContent: 'start' }}>
          {group.state === 'in' && <Card><Form action={writePost} submit="Post" clear quiet>{hidden}<Field label="Write to the group" wide><textarea name="body" required maxLength={3000} /></Field></Form></Card>}
          <Card title="Messages">{posts.length ? <ul className="list talk">{posts.map(post => <li key={post.id}><Face person={post} /><div className="who"><h3>{post.name} <small>{moment(post.at)}</small></h3><p className="said">{post.body}</p></div>{(post.member_id === me.id || group.mine || me.is_admin) && <Form action={removePost} className="buttons" submit="Remove" tone="plain small" quiet><input type="hidden" name="id" value={post.id} /></Form>}</li>)}</ul> : <Empty>No messages yet. Say hello.</Empty>}</Card>
        </div>
        <div className="stack w4" style={{ alignContent: 'start' }}>
          {group.about && <Card title="About"><p style={{ whiteSpace: 'pre-line' }}>{group.about}</p></Card>}
          <Card title="Members"><ul className="list">{people.map(person => <li key={person.id}><div className="who" style={{ flexBasis: 120 }}><h3>{person.name}</h3></div>{person.is_owner ? <Tag>Owner</Tag> : person.state === 'invited' ? <Tag kind="waiting">Invited</Tag> : null}{group.mine && !person.is_owner && <>{person.state === 'asked' && step(person, 'accept', 'Accept')}{step(person, 'remove', person.state === 'asked' ? 'Decline' : 'Remove')}</>}</li>)}</ul></Card>
          {group.mine && <Card title="Invite someone"><Form action={manageGroup} submit="Invite" clear>{hidden}<input type="hidden" name="step" value="invite" /><Field label="Member" wide><select name="member" required><option value="">Choose</option>{others.map(person => <option key={person.id} value={person.id}>{[person.name, person.chapter].filter(Boolean).join(', ')}</option>)}</select></Field></Form></Card>}
          {(group.mine || me.is_admin) && <Card title="Manage">
            {group.mine && <details><summary className="text-link">Change the group</summary><Form action={saveGroup} submit="Save">{hidden}<Field label="Name" wide><input name="name" required maxLength={80} defaultValue={group.name} /></Field><Field label="About" wide><textarea name="about" maxLength={500} defaultValue={group.about} /></Field><label className="tick wide"><input type="checkbox" name="is_open" value="no" defaultChecked={!group.is_open} />People need my OK to join</label></Form></details>}
            <details style={{ marginTop: 10 }}><summary className="text-link">Delete the group</summary><p className="quiet" style={{ margin: '10px 0' }}>All its messages are deleted too.</p><Form action={manageGroup} className="buttons" submit="Delete it" tone="danger">{hidden}<input type="hidden" name="step" value="delete" /></Form></details>
          </Card>}
        </div>
      </div>
    </>
  );
}
