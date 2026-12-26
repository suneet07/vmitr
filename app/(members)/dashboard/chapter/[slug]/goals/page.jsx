import { removeGoal, saveGoal } from '../../../../actions/plan';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { addDays, day, goalKinds, number, today } from '@/lib/app/format';
import { goalsFor } from '@/lib/app/goals';

export const metadata = { title: 'Goals' };

export default async function Goals({ params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'growth');
  const [goals, people] = await Promise.all([goalsFor(chapter.id), sql`select id, name from members where chapter_id = ${chapter.id} and status = 'active' order by name`]);
  const hidden = <input type="hidden" name="chapter" value={slug} />;
  return (
    <>
      <PageHead title="Goals" />
      <Card title="Set a goal"><Form action={saveGoal} submit="Set the goal" clear>{hidden}
        <Field label="For"><select name="member"><option value="">The whole chapter</option><option value="each">Each member, the same goal</option>{people.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
        <Field label="What to count"><select name="kind">{Object.entries(goalKinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
        <Field label="Target"><input name="target" type="number" min={1} max={10000} required /></Field>
        <Field label="From"><input name="from_on" type="date" required defaultValue={today()} /></Field>
        <Field label="Until"><input name="to_on" type="date" required defaultValue={addDays(today(), 90)} /></Field>
      </Form></Card>
      <Card title="Goals now">{goals.length ? <div className="table"><table><thead><tr><th>For</th><th>Goal</th><th>Dates</th><th className="num">So far</th><th /></tr></thead><tbody>{goals.map(row => <tr key={row.id}><td>{row.name ?? 'The whole chapter'}</td><td>{number(row.target)} {goalKinds[row.kind].toLowerCase()}</td><td>{day(row.from_on)} to {day(row.to_on)}</td><td className="num">{number(row.done)}, {Math.min(100, Math.round((row.done / row.target) * 100))}%</td><td><Form action={removeGoal} className="buttons" submit="Remove" tone="plain small" quiet>{hidden}<input type="hidden" name="id" value={row.id} /></Form></td></tr>)}</tbody></table></div> : <Empty>No goals yet. Members see their goals under My activity.</Empty>}</Card>
    </>
  );
}
