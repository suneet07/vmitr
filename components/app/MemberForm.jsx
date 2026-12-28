import { saveMember } from '@/app/(members)/actions/admin';
import { jobNames, jobWork, phoneText, today } from '@/lib/app/format';
import { Field } from './Bits';
import Form from './Form';

/* Adding and editing a member use the same form. `options` holds what there is to choose from. */
export default function MemberForm({ member, options: { chapters, categories, regions, people } }) {
  return (
    <Form action={saveMember} submit={member ? 'Save changes' : 'Add the member'}>
      {member && <input type="hidden" name="id" value={member.id} />}
      <Field label="Name"><input name="name" required maxLength={100} defaultValue={member?.name} /></Field>
      <Field label="Business name"><input name="company" maxLength={200} defaultValue={member?.company} /></Field>
      <Field label="Email address" hint="They sign in with this."><input name="email" type="email" required defaultValue={member?.email} /></Field>
      <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" required defaultValue={member && phoneText(member.phone)} /></Field>
      <Field label="Chapter"><select name="chapter_id" defaultValue={member?.chapter_id ?? ''}><option value="">No chapter</option>{chapters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Category"><select name="category_id" defaultValue={member?.category_id ?? ''}><option value="">Choose a category</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <label className="tick wide"><input type="checkbox" name="category_exception" value="yes" defaultChecked={member?.category_exception} /><span>Allow a second member in this category<br /><small>Normally a chapter has one member per category.</small></span></label>
      <Field label="Joined"><input name="joined_on" type="date" required defaultValue={member?.joined_on ?? today()} /></Field>
      <Field label="Renewal"><input name="renews_on" type="date" defaultValue={member?.renews_on ?? ''} /></Field>
      <Field label="Brought to Vmitr by"><select name="sponsor_id" defaultValue={member?.sponsor_id ?? ''}><option value="">No one in particular</option>{people.filter(item => item.id !== member?.id).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <fieldset className="wide"><legend>Chapter jobs</legend><div style={{ display: 'grid', gap: 10 }}>
        {Object.entries(jobWork).map(([job, text]) => <label key={job} className="tick"><input type="checkbox" name={`job-${job}`} value="yes" defaultChecked={member?.jobs?.includes(job)} /><span>{jobNames[job]} <small>{text}</small></span></label>)}
      </div></fieldset>
      <fieldset className="wide"><legend>Looks after chapters</legend><div style={{ display: 'grid', gap: 10 }}>
        <label className="tick"><input type="checkbox" name="is_admin" value="yes" defaultChecked={member?.is_admin} /><span>Vmitr admin <small>manages every chapter and member</small></span></label>
        {regions.map(item => <label key={item.id} className="tick"><input type="checkbox" name="regions" value={item.id} defaultChecked={member?.regions.includes(item.id)} /><span>Regional manager of {item.name} <small>runs its chapters, approves applications and gives out jobs</small></span></label>)}
        <details open={member?.advises.length > 0}><summary className="text-link">Chapter adviser</summary><p className="quiet" style={{ margin: '8px 0' }}>Sees everything in these chapters except money and applications, and changes nothing.</p><div className="picker">{chapters.map(item => <label key={item.id} className="tick"><input type="checkbox" name="advises" value={item.id} defaultChecked={member?.advises.includes(item.id)} /><span>{item.name}</span></label>)}</div></details>
      </div></fieldset>
    </Form>
  );
}
