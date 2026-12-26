import { notFound } from 'next/navigation';
import { deleteEntry, saveBusiness } from '../../../actions/member';
import { Card, Field, PageHead } from '@/components/app/Bits';
import Delete from '@/components/app/Delete';
import Form from '@/components/app/Form';
import GiverField from '@/components/app/GiverField';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { colleagues, openEntry, personOption } from '@/lib/app/entries';
import { businessKind, today } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Record business' };

export default async function AddBusiness({ searchParams }) {
  const me = await requireChapterMember();
  const { id, referral } = await searchParams;
  const entry = await openEntry('business', 'member_id', me, id);
  const linked = entry?.referral_id ?? (isId(referral) ? referral : null);
  const [source] = linked ? await sql`
    select r.id, r.contact_name, m.name as giver, exists (select from business where referral_id = r.id) as earlier
    from referrals r join members m on m.id = r.giver_id where r.id = ${linked} and r.receiver_id = ${me.id}` : [];
  if (linked && !source) notFound();
  const people = await colleagues(me);
  /* An entry may thank someone who has left the chapter since */
  if (entry?.giver_id && !people.some(person => person.id === entry.giver_id)) people.push(...await sql`select id, name, company from members where id = ${entry.giver_id}`);
  return (
    <div className="narrow">
      <PageHead title={entry ? 'Change the entry' : 'Record business'} />
      <Card>
        <Form action={saveBusiness} submit={entry ? 'Save changes' : 'Record business'}>
          {entry && <input type="hidden" name="id" value={entry.id} />}
          {source
            ? <p className="ask wide"><input type="hidden" name="referral" value={source.id} />From {source.giver}’s referral of {source.contact_name}. If no money has come in yet, you can leave this page and record it later.</p>
            : <GiverField people={people.map(personOption)} value={entry ? entry.giver_id ?? 'other' : ''} name={entry?.giver_name} />}
          <Field label="Amount in rupees" hint="Only you can see this. Your chapter sees totals."><input name="amount" required inputMode="numeric" defaultValue={entry?.amount} /></Field>
          <Field label="Date"><input name="received_on" type="date" required max={today()} defaultValue={entry?.received_on ?? today()} /></Field>
          <fieldset className="wide"><legend>What kind of business?</legend><div className="choices">{Object.entries(businessKind).map(([key, label]) => <label key={key}><input type="radio" name="kind" value={key} defaultChecked={key === (entry?.kind ?? (source?.earlier ? 'repeat' : 'new'))} />{label}</label>)}</div><small>Another payment from the same customer is repeat business, not a new referral. “From introductions” is work from someone your customer sent.</small></fieldset>
          <Field label="Note" hint="Only you can see this." wide><textarea name="note" maxLength={1000} defaultValue={entry?.note} /></Field>
        </Form>
      </Card>
      {entry && <p style={{ marginTop: 16 }}><Delete action={deleteEntry} kind="business" id={entry.id} /></p>}
    </div>
  );
}
