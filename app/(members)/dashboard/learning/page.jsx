import Link from 'next/link';
import { removeLearning, saveLearning } from '../../actions/network';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, learningKinds, number, plural, today } from '@/lib/app/format';

export const metadata = { title: 'Learning' };

export default async function Learning() {
  const me = await requireChapterMember();
  const [rows, [sum]] = await Promise.all([sql`select * from learning where member_id = ${me.id} order by learned_on desc limit 200`, sql`select coalesce(sum(hours), 0)::int as half from learning where member_id = ${me.id} and learned_on > india_today() - 182`]);
  return (
    <>
      <PageHead title="Learning"><Link className="btn plain" href="/dashboard/training">Vmitr courses</Link></PageHead>
      <div className="grid">
        <Card className="w4" title="Last 6 months"><p className="big">{number(sum.half)}</p><p className="quiet">{sum.half === 1 ? 'hour' : 'hours'} of learning</p></Card>
        <Card className="w8" title="Add learning"><Form action={saveLearning} submit="Add" clear>
          <Field label="Name"><input name="title" required maxLength={200} placeholder="For example: a book’s title" /></Field>
          <Field label="Kind"><select name="kind">{Object.entries(learningKinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
          <Field label="Hours"><input name="hours" type="number" min={1} max={10} required defaultValue={1} /></Field>
          <Field label="Date"><input name="learned_on" type="date" required max={today()} defaultValue={today()} /></Field>
        </Form></Card>
        <Card title="What you learned">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3>{row.title}</h3><p>{[learningKinds[row.kind], day(row.learned_on)].join(' · ')}</p></div><span>{plural(row.hours, 'hour')}</span>{!row.meeting_id && !row.source && <Form action={removeLearning} className="buttons" submit="Remove" tone="plain small" quiet><input type="hidden" name="id" value={row.id} /></Form>}</li>)}</ul> : <Empty>Courses and events you attend at Vmitr are added by themselves. Add books, podcasts and workshops here.</Empty>}</Card>
      </div>
    </>
  );
}
