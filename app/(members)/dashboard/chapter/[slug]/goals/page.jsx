import { removeGoal, saveGoal } from '../../../../actions/plan';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Table from '@/components/app/Table';
import { at, load } from '@/lib/app/api';
import { addDays, day, goalKinds, number, today } from '@/lib/app/format';

export const metadata = { title: 'Goals' };

export default async function Goals({ params }) {
  const { slug } = await params;
  const { goals, people } = await load(at`/chapters/${slug}/goals`);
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
      <Card title="Goals now">{goals.length ? <Table><thead><tr><th>For</th><th>Goal</th><th>Dates</th><th className="num">So far</th><th /></tr></thead><tbody>{goals.map(row => <tr key={row.id}><td>{row.name ?? 'The whole chapter'}</td><td>{number(row.target)} {goalKinds[row.kind].toLowerCase()}</td><td>{day(row.from_on)} to {day(row.to_on)}</td><td className="num">{number(row.done)}, {Math.min(100, Math.round((row.done / row.target) * 100))}%</td><td><Form action={removeGoal} className="buttons" submit="Remove" confirm="Yes, remove" tone="plain small" quiet>{hidden}<input type="hidden" name="id" value={row.id} /></Form></td></tr>)}</tbody></Table> : <Empty>No goals yet. Members see their goals under My activity.</Empty>}</Card>
    </>
  );
}
