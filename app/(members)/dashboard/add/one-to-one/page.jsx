import { deleteEntry, saveOneToOne } from '../../../actions/member';
import { Card, Field, PageHead } from '@/components/app/Bits';
import Delete from '@/components/app/Delete';
import Form from '@/components/app/Form';
import { requireChapterMember } from '@/lib/app/auth';
import { colleagues, openEntry, personOption } from '@/lib/app/entries';
import { today } from '@/lib/app/format';

export const metadata = { title: 'Record a one-to-one' };

export default async function AddOneToOne({ searchParams }) {
  const me = await requireChapterMember();
  const { id, with: other } = await searchParams;
  const entry = await openEntry('one_to_ones', 'member_id', me, id);
  const people = await colleagues(me);
  return (
    <div className="narrow">
      <PageHead title={entry ? 'Change the one-to-one' : 'Record a one-to-one'} />
      <Card>
        <Form action={saveOneToOne} submit={entry ? 'Save changes' : 'Record the one-to-one'}>
          {entry && <input type="hidden" name="id" value={entry.id} />}
          <Field label="Who did you meet?"><select name="other" required defaultValue={entry?.other_id ?? other ?? ''}><option value="">Choose a member</option>{people.map(personOption)}</select></Field>
          <Field label="Date"><input name="met_on" type="date" required max={today()} defaultValue={entry?.met_on ?? today()} /></Field>
          <fieldset><legend>Who invited?</legend><div className="choices">
            <label><input type="radio" name="invited_by" value="me" defaultChecked={!entry || entry.invited_by === me.id} />I did</label>
            <label><input type="radio" name="invited_by" value="them" defaultChecked={entry && entry.invited_by !== me.id} />They did</label>
          </div></fieldset>
          <Field label="Where?"><input name="place" maxLength={200} defaultValue={entry?.place} /></Field>
          <Field label="What did you talk about?" hint="You and the other member can read this." wide><textarea name="notes" maxLength={1000} defaultValue={entry?.notes} /></Field>
        </Form>
      </Card>
      {entry && <p style={{ marginTop: 16 }}><Delete action={deleteEntry} kind="one-to-one" id={entry.id} /></p>}
    </div>
  );
}
