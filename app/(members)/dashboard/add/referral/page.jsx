import { deleteEntry, saveReferral } from '../../../actions/member';
import { Card, Field, PageHead } from '@/components/app/Bits';
import Delete from '@/components/app/Delete';
import Form from '@/components/app/Form';
import { requireChapterMember } from '@/lib/app/auth';
import { colleagues, openEntry, personOption } from '@/lib/app/entries';
import { heat } from '@/lib/app/format';

export const metadata = { title: 'Give a referral' };

export default async function AddReferral({ searchParams }) {
  const me = await requireChapterMember();
  const { id, to } = await searchParams;
  const entry = await openEntry('referrals', 'giver_id', me, id);
  const people = await colleagues(me);
  return (
    <div className="narrow">
      <PageHead title={entry ? 'Change the referral' : 'Give a referral'} />
      <Card>
        <Form action={saveReferral} submit={entry ? 'Save changes' : 'Give the referral'}>
          {entry && <input type="hidden" name="id" value={entry.id} />}
          <Field label="Who is it for?" wide><select name="receiver" required defaultValue={entry?.receiver_id ?? to ?? ''}><option value="">Choose a member</option>{people.map(personOption)}</select></Field>
          <fieldset className="wide"><legend>Who needs the service?</legend><div className="choices">
            <label><input type="radio" name="own_need" value="no" defaultChecked={!entry?.own_need} />Someone I know</label>
            <label><input type="radio" name="own_need" value="yes" defaultChecked={entry?.own_need} />I need it myself</label>
          </div></fieldset>
          <Field label="Contact’s name"><input name="contact_name" required maxLength={200} defaultValue={entry?.contact_name} /></Field>
          <Field label="Phone number"><input name="contact_phone" type="tel" inputMode="tel" defaultValue={entry?.contact_phone} /></Field>
          <Field label="Email address" hint="A phone number or an email address is needed."><input name="contact_email" type="email" defaultValue={entry?.contact_email} /></Field>
          <Field label="What have you already done?"><input name="introduced" maxLength={200} placeholder="For example: told them you will call" defaultValue={entry?.introduced} /></Field>
          <fieldset className="wide"><legend>How ready are they?</legend><div className="choices">{heat.map((label, level) => level > 0 && <label key={level}><input type="radio" name="heat" value={level} defaultChecked={level === (entry?.heat ?? 3)} />{label}</label>)}</div></fieldset>
          <Field label="What do they need?" wide><textarea name="note" maxLength={1000} defaultValue={entry?.note} /></Field>
        </Form>
      </Card>
      {entry && <p style={{ marginTop: 16 }}><Delete action={deleteEntry} kind="referral" id={entry.id} /></p>}
    </div>
  );
}
