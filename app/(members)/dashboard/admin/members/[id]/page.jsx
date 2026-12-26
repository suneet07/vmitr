import { notFound } from 'next/navigation';
import { erase, invite, setStatus } from '../../../../actions/admin';
import { Card, Field, News, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import MemberForm from '@/components/app/MemberForm';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { memberStatus } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Edit a member' };

export default async function EditMember({ params, searchParams }) {
  const me = await requireAdmin();
  const { id } = await params;
  const [member] = isId(id) ? await sql`select *, array(select job from jobs where member_id = members.id) as jobs from members where id = ${id}` : [];
  if (!member) notFound();
  const hidden = <input type="hidden" name="id" value={id} />;
  const status = (value, label, tone) => <Form action={setStatus} submit={label} tone={tone} className="buttons">{hidden}<input type="hidden" name="status" value={value} /></Form>;
  return (
    <>
      <PageHead title={member.name}><Tag kind={member.status}>{memberStatus[member.status]}</Tag></PageHead>
      <News done={(await searchParams).done} />
      <div className="grid">
        <div className="w8">{member.email ? <Card title="Details"><MemberForm key={JSON.stringify([member.name, member.category_id, member.company])} member={member} /></Card> : <Card><p className="quiet">This person’s details were erased. Their past entries still count in reports.</p></Card>}</div>
        <div className="stack w4" style={{ alignContent: 'start' }}>
          {member.status === 'active' && <Card title={member.auth_id ? 'New password link' : 'Sign-in link'}><p className="quiet" style={{ marginBottom: 14 }}>{member.auth_id ? 'If they forgot their password, send them a new link.' : 'They have not opened their account yet. Send them a link to choose a password.'}</p><Form action={invite} submit="Make a link" className="form">{hidden}</Form></Card>}
          {member.email && id !== me.id && <Card title="Membership"><div style={{ display: 'grid', gap: 14 }}>
            {member.status !== 'active' && status('active', 'Make active again', 'plain')}
            {member.status === 'active' && status('suspended', 'Suspend', 'plain')}
            {member.status !== 'left' && <details><summary className="text-link">Remove from Vmitr</summary><p className="quiet" style={{ margin: '10px 0' }}>Their login is deleted and their category opens up. Past entries stay in the reports.</p>{status('left', 'Remove this member', 'danger')}</details>}
          </div></Card>}
          {member.email && member.status === 'left' && <Card title="Erase personal details"><p className="quiet" style={{ marginBottom: 14 }}>For a data deletion request. This cannot be undone.</p><Form action={erase} submit="Erase their details" tone="danger">{hidden}<Field label="Type ERASE to confirm" wide><input name="confirm" autoComplete="off" /></Field></Form></Card>}
        </div>
      </div>
    </>
  );
}
