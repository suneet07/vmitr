import { changePassword } from '../../actions/account';
import { removePicture, requestChange, saveProfile } from '../../actions/member';
import { Card, Face, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import NewPassword from '@/components/app/NewPassword';
import Picture from '@/components/app/Picture';
import { load } from '@/lib/app/api';
import { requireMember } from '@/lib/app/auth';
import { day, phoneText } from '@/lib/app/format';

export const metadata = { title: 'My profile' };

const words = { name: 'Name', company: 'Business name', category: 'Category' };

export default async function Profile() {
  const [me, { categories, waiting, gallery }] = await Promise.all([requireMember(), load('/me/options')]);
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
          <Card title="Pictures of your work">
            {gallery.length > 0 && <ul className="gallery">{gallery.map(id => <li key={id}><img src={`/api/image/${id}`} alt="From your work" /><Form action={removePicture} className="buttons" submit="Remove" tone="plain small" quiet><input type="hidden" name="id" value={id} /></Form></li>)}</ul>}
            {gallery.length < 6 ? <div className="pictures"><Picture which="gallery" label="Add a picture" /></div> : <p className="quiet">Six pictures is the most. Remove one to add another.</p>}
          </Card>
          <Card title="What members see">
            <Form action={saveProfile} submit="Save my profile">
              <Field label="This week’s ask" hint="One person or company you would like to meet." wide><input name="weekly_ask" maxLength={300} defaultValue={me.weekly_ask} /></Field>
              <Field label="Your ideal referral" wide><textarea name="ideal_referral" maxLength={600} defaultValue={me.ideal_referral} /></Field>
              <Field label="About your business" wide><textarea name="about" maxLength={1500} defaultValue={me.about} /></Field>
              <Field label="Keywords" hint="Words people might search for, with commas between them." wide><input name="keywords" maxLength={300} defaultValue={me.keywords} /></Field>
              <Field label="Introduction read out before you speak" hint="The meeting lead reads this when you are the speaker." wide><textarea name="introduction" maxLength={1200} defaultValue={me.introduction} /></Field>
              <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" required defaultValue={phoneText(me.phone)} /></Field>
              <Field label="Area"><input name="city" maxLength={80} placeholder="For example: Pitampura" defaultValue={me.city} /></Field>
              <Field label="Website"><input name="website" inputMode="url" defaultValue={me.website} /></Field>
              <Field label="Video about your business" hint="A YouTube or other link."><input name="video" inputMode="url" defaultValue={me.video} /></Field>
              {[['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['facebook', 'Facebook']].map(([name, label]) => <Field key={name} label={label}><input name={name} inputMode="url" placeholder="https://" defaultValue={me[name]} /></Field>)}
              <Field label="GSTIN"><input name="gstin" maxLength={15} autoCapitalize="characters" defaultValue={me.gstin} /></Field>
              <Field label="PAN" hint="Only you can see this. It will be used on invoices."><input name="pan" maxLength={10} autoCapitalize="characters" defaultValue={me.pan} /></Field>
            </Form>
          </Card>
        </div>
        <div className="stack w4" style={{ alignContent: 'start' }}>
          <Card title="Membership"><dl className="facts">
            {[['Name', me.name], ['Business name', me.company], ['Category', me.category], ['Email', me.email], ['Chapter', me.chapter], ['Member since', day(me.joined_on)], ['Renewal', day(me.renews_on)]].map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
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
          <Card title="Password">
            <details><summary className="text-link">Change my password</summary>
              <Form action={changePassword} submit="Change my password" clear>
                <input type="hidden" name="username" autoComplete="username" value={me.email} readOnly />
                <Field label="Current password" wide><input name="current" type="password" autoComplete="current-password" required /></Field>
                <NewPassword wide />
                <p className="quiet wide">Your other devices will be signed out. If you forgot your current password, ask Vmitr for a new link.</p>
              </Form>
            </details>
          </Card>
        </div>
      </div>
    </>
  );
}
