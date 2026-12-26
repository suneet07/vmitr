import { saveMember } from '@/app/(members)/actions/admin';
import { sql } from '@/lib/app/db';
import { jobNames, phoneText, planNames, today } from '@/lib/app/format';
import { Field } from './Bits';
import Form from './Form';

/* Adding and editing a member use the same form */
export default async function MemberForm({ member }) {
  const [chapters, categories] = await Promise.all([sql`select id, name from chapters where active or id = ${member?.chapter_id ?? null} order by name`, sql`select id, name from categories where active or id = ${member?.category_id ?? null} order by name`]);
  return (
    <Form action={saveMember} submit={member ? 'Save changes' : 'Add the member'}>
      {member && <input type="hidden" name="id" value={member.id} />}
      <Field label="Name"><input name="name" required maxLength={100} defaultValue={member?.name} /></Field>
      <Field label="Business name"><input name="company" maxLength={200} defaultValue={member?.company} /></Field>
      <Field label="Email address" hint="They sign in with this."><input name="email" type="email" required defaultValue={member?.email} /></Field>
      <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" required defaultValue={member && phoneText(member.phone)} /></Field>
      <Field label="Chapter"><select name="chapter_id" defaultValue={member?.chapter_id ?? ''}><option value="">No chapter (Vmitr staff)</option>{chapters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Category"><select name="category_id" defaultValue={member?.category_id ?? ''}><option value="">Choose a category</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <label className="tick wide"><input type="checkbox" name="category_exception" value="yes" defaultChecked={member?.category_exception} /><span>Allow a second member in this category<br /><small>Normally a chapter has one member per category.</small></span></label>
      <Field label="Plan"><select name="plan" defaultValue={member?.plan ?? ''}><option value="">Not set</option>{Object.entries(planNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
      <Field label="Joined"><input name="joined_on" type="date" required defaultValue={member?.joined_on ?? today()} /></Field>
      <Field label="Renewal"><input name="renews_on" type="date" defaultValue={member?.renews_on ?? ''} /></Field>
      <fieldset className="wide"><legend>Chapter jobs</legend><div style={{ display: 'grid', gap: 10 }}>
        {Object.entries({ head: 'runs everything in the chapter', meetings: 'takes attendance and sees reports', visitors: 'follows up visitors' }).map(([job, text]) => <label key={job} className="tick"><input type="checkbox" name={`job-${job}`} value="yes" defaultChecked={member?.jobs?.includes(job)} /><span>{jobNames[job]} <small>{text}</small></span></label>)}
        <label className="tick"><input type="checkbox" name="is_admin" value="yes" defaultChecked={member?.is_admin} /><span>Vmitr admin <small>manages every chapter and member</small></span></label>
      </div></fieldset>
    </Form>
  );
}
