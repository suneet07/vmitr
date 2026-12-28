import { saveChapter } from '@/app/(members)/actions/admin';
import { stageNames, weekdays } from '@/lib/app/format';
import { Card, Field, PageHead } from './Bits';
import Form from './Form';

export default function ChapterForm({ chapter, regions }) {
  return (
    <div className="narrow">
      <PageHead title={chapter?.name ?? 'Create a chapter'} />
      <Card>
        <Form action={saveChapter} submit={chapter ? 'Save changes' : 'Create the chapter'}>
          {chapter && <input type="hidden" name="id" value={chapter.id} />}
          <Field label="Name"><input name="name" required maxLength={80} defaultValue={chapter?.name} /></Field>
          <Field label="Area"><input name="area" maxLength={80} placeholder="For example: North Delhi" defaultValue={chapter?.area} /></Field>
          <Field label="Meeting day"><select name="meeting_day" defaultValue={chapter?.meeting_day ?? 3}>{weekdays.map((name, index) => <option key={name} value={index}>{name}</option>)}</select></Field>
          <Field label="Start time"><input name="meeting_time" type="time" required defaultValue={chapter?.meeting_time.slice(0, 5) ?? '08:00'} /></Field>
          <Field label="Venue" wide><input name="venue" required maxLength={300} defaultValue={chapter?.venue} /></Field>
          <Field label="Google Maps link" wide><input name="map_link" inputMode="url" defaultValue={chapter?.map_link ?? ''} /></Field>
          <Field label="Region"><select name="region_id" defaultValue={chapter?.region_id ?? ''}><option value="">None</option>{regions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="Stage" hint="A planned chapter is not shown to the public. A forming one takes visitors and applications."><select name="stage" defaultValue={chapter?.stage ?? 'running'}>{Object.entries(stageNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
          <Field label="Starts on" hint="For a planned or forming chapter."><input type="date" name="starts_on" defaultValue={chapter?.starts_on ?? ''} /></Field>
          <label className="tick wide"><input type="checkbox" name="active" value="yes" defaultChecked={chapter?.active ?? true} /><span>Open<br /><small>A closed chapter plans no new meetings and takes no visitors.</small></span></label>
          {chapter && <p className="quiet wide">A new day, time or venue applies to coming meetings only. Dates that already have visitors stay as they are.</p>}
        </Form>
      </Card>
    </div>
  );
}
