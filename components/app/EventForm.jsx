import { saveEvent } from '@/app/(members)/actions/office';
import { sql } from '@/lib/app/db';
import { Field } from './Bits';
import Form from './Form';

export default async function EventForm({ event }) {
  const chapters = await sql`select id, name from chapters where active order by name`;
  return (
    <Form action={saveEvent} submit={event ? 'Save' : 'Add the event'} clear={!event}>
      {event && <input type="hidden" name="id" value={event.id} />}
      <Field label="Title"><input name="title" required maxLength={120} defaultValue={event?.title} /></Field>
      <Field label="For"><select name="chapter" defaultValue={event?.chapter_id ?? ''}><option value="">Everyone at Vmitr</option>{chapters.map(row => <option key={row.id} value={row.id}>{row.name} chapter</option>)}</select></Field>
      <Field label="Date"><input name="held_on" type="date" required defaultValue={event?.held_on} /></Field>
      <Field label="Start"><input name="start_time" type="time" required defaultValue={event?.start_time?.slice(0, 5)} /></Field>
      <Field label="Place" wide><input name="place" required maxLength={300} defaultValue={event?.place} /></Field>
      <Field label="Places (empty for no limit)"><input name="seats" type="number" min={1} max={10000} defaultValue={event?.seats ?? ''} /></Field>
      <Field label="Price before GST, ₹" hint="0 means free."><input name="price" type="number" min={0} max={1000000} required defaultValue={event?.price ?? 0} /></Field>
      <Field label="Learning hours" hint="Added for everyone who came."><input name="learning_hours" type="number" min={0} max={10} required defaultValue={event?.learning_hours ?? 0} /></Field>
      <Field label="About" wide><textarea name="about" maxLength={3000} defaultValue={event?.about} /></Field>
    </Form>
  );
}
