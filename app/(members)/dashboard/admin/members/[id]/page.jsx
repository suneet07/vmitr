import { notFound } from 'next/navigation';
import { erase, invite, setStatus } from '../../../../actions/admin';
import { adminRenewal } from '../../../../actions/pay';
import { Card, Field, News, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import MemberForm from '@/components/app/MemberForm';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, memberStatus, paymentMethods } from '@/lib/app/format';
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
          {member.email && member.chapter_id && member.status !== 'left' && <Card title="Record a renewal"><details><summary className="text-link">{member.renews_on ? `Runs until ${day(member.renews_on)}` : 'No renewal date yet'}</summary><Form action={adminRenewal} submit="Record the payment" clear>
            <input type="hidden" name="member" value={id} />
            <Field label="Years"><select name="years"><option>1</option><option>2</option><option>3</option></select></Field>
            <Field label="Amount before GST, ₹"><input name="amount" inputMode="numeric" required /></Field>
            <Field label="Paid by"><select name="method">{Object.entries(paymentMethods).filter(([key]) => !['online', 'test'].includes(key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
            <Field label="Reference (optional)"><input name="reference" maxLength={100} /></Field>
          </Form></details></Card>}
          {member.email && member.status === 'left' && <Card title="Erase personal details"><p className="quiet" style={{ marginBottom: 14 }}>For a data deletion request. This cannot be undone.</p><Form action={erase} submit="Erase their details" tone="danger">{hidden}<Field label="Type ERASE to confirm" wide><input name="confirm" autoComplete="off" /></Field></Form></Card>}
        </div>
      </div>
    </>
  );
}
