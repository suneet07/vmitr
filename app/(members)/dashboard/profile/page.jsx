import { requestChange, saveProfile } from '../../actions/member';
import { Card, Face, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Picture from '@/components/app/Picture';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, phoneText, planNames } from '@/lib/app/format';

export const metadata = { title: 'My profile' };

const words = { name: 'Name', company: 'Business name', category: 'Category' };

export default async function Profile() {
  const me = await requireMember();
  const [categories, waiting] = await Promise.all([
    sql`select id, name from categories where active order by name`,
    sql`select r.field, coalesce(k.name, r.value) as value from change_requests r left join categories k on r.field = 'category' and k.id::text = r.value where r.member_id = ${me.id} and r.status = 'waiting'`,
  ]);
  return (
    <>
      <PageHead title="My profile" />
      <div className="grid">
        <div className="stack w8" style={{ alignContent: 'start' }}>
          <Card title="Pictures"><div className="pictures">
            <Picture which="photo" label="Choose your photo"><Face person={me} large /></Picture>
            <Picture which="logo" label="Choose your logo">
              {me.logo_id && <img src={`/api/image/${me.logo_id}`} alt="Your logo" style={{ maxWidth: 140, maxHeight: 104 }} />}
            </Picture>
          </div></Card>
          <Card title="What members see">
            <Form action={saveProfile} submit="Save my profile">
              <Field label="This week’s ask" hint="One person or company you would like to meet." wide><input name="weekly_ask" maxLength={300} defaultValue={me.weekly_ask} /></Field>
              <Field label="Your ideal referral" wide><textarea name="ideal_referral" maxLength={600} defaultValue={me.ideal_referral} /></Field>
              <Field label="About your business" wide><textarea name="about" maxLength={1500} defaultValue={me.about} /></Field>
              <Field label="Keywords" hint="Words people might search for, with commas between them." wide><input name="keywords" maxLength={300} defaultValue={me.keywords} /></Field>
              <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" required defaultValue={phoneText(me.phone)} /></Field>
              <Field label="Area"><input name="city" maxLength={80} placeholder="For example: Pitampura" defaultValue={me.city} /></Field>
              <Field label="Website"><input name="website" inputMode="url" defaultValue={me.website} /></Field>
              <Field label="GSTIN"><input name="gstin" maxLength={15} autoCapitalize="characters" defaultValue={me.gstin} /></Field>
              <Field label="PAN" hint="Only you can see this. It will be used on invoices."><input name="pan" maxLength={10} autoCapitalize="characters" defaultValue={me.pan} /></Field>
            </Form>
          </Card>
        </div>
        <div className="stack w4" style={{ alignContent: 'start' }}>
          <Card title="Membership"><dl className="facts">
            {[['Name', me.name], ['Business name', me.company], ['Category', me.category], ['Email', me.email], ['Chapter', me.chapter], ['Plan', planNames[me.plan]], ['Member since', day(me.joined_on)], ['Renewal', day(me.renews_on)]].map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl></Card>
          <Card title="Ask for a change">
            <p className="quiet" style={{ marginBottom: 14 }}>Vmitr checks changes to your name, business name and category.</p>
            {waiting.map(item => <p key={item.field} className="ask" style={{ marginBottom: 12 }}>{words[item.field]}: “{item.value}” is waiting for approval.</p>)}
            {['name', 'company', 'category'].map(field => (
              <details key={field} style={{ marginBottom: 10 }}><summary className="text-link">Change my {words[field].toLowerCase()}</summary>
                <Form action={requestChange} submit="Send for approval" tone="plain" clear>
                  <input type="hidden" name="field" value={field} />
                  {field === 'category' ? <Field label="New category" wide><select name="category" required><option value="">Choose</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field> : <Field label={`New ${words[field].toLowerCase()}`} wide><input name="value" required maxLength={field === 'name' ? 100 : 200} /></Field>}
                </Form>
              </details>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
