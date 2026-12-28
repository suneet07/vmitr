import { startMentoring, stopMentoring } from '../../../../actions/plan';
import { Card, Empty, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { at, load } from '@/lib/app/api';
import { day } from '@/lib/app/format';

export const metadata = { title: 'Mentoring' };

export default async function Mentoring({ params }) {
  const { slug } = await params;
  const { rows, people, weeks } = await load(at`/chapters/${slug}/mentoring`);
  const hidden = <input type="hidden" name="chapter" value={slug} />;
  return (
    <>
      <PageHead title="Mentoring" />
      <Card title="Give a new member a mentor"><Form action={startMentoring} submit="Start the eight weeks" clear>{hidden}
        <Field label="New member"><select name="mentee" required defaultValue=""><option value="">Choose</option>{people.filter(row => !row.paired).map(row => <option key={row.id} value={row.id}>{row.name}{row.fresh ? ' (new)' : ''}</option>)}</select></Field>
        <Field label="Mentor"><select name="mentor" required defaultValue=""><option value="">Choose</option>{people.filter(row => !row.fresh).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
      </Form></Card>
      <Card title="Mentoring now">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3>{row.mentee}, with {row.mentor}</h3><p>Started {day(row.started_on)}, week {row.week}</p></div><Tag kind={row.done.length === 8 ? 'won' : row.done.length < row.week - 1 ? 'late' : ''}>{row.done.length} of 8 weeks done</Tag><Form action={stopMentoring} className="buttons" submit="End" confirm="Yes, end it" tone="plain small" quiet>{hidden}<input type="hidden" name="id" value={row.id} /></Form></li>)}</ul> : <Empty>No one has a mentor yet.</Empty>}</Card>
      <Card title="The eight weeks"><ol className="numbered">{weeks.map(week => <li key={week}>{week}</li>)}</ol></Card>
    </>
  );
}
