import { addHours, assignCourse, saveTopic, unassignCourse } from '../../../../actions/care';
import { Card, Empty, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Table from '@/components/app/Table';
import { at, load } from '@/lib/app/api';
import { day, jobNames, learningKinds, longDay, today } from '@/lib/app/format';

export const metadata = { title: 'Education' };

/* The education coordinator's page */
export default async function Education({ params }) {
  const { slug } = await params;
  const { people, assignments, courses, topics } = await load(at`/chapters/${slug}/education`);
  const hidden = <input type="hidden" name="chapter" value={slug} />;
  const tick = <fieldset className="wide"><legend>Who?</legend><div className="picker">{people.map(person => <label className="tick" key={person.id}><input type="checkbox" name="members" value={person.id} /><span>{person.name}</span></label>)}</div></fieldset>;
  const state = row => (row.finished ? ['won', 'Finished'] : row.late ? ['late', `Late, ${row.done} of ${row.lessons} done`] : ['', `${row.done} of ${row.lessons} done`]);
  return (
    <>
      <PageHead title="Education" />
      <Card title="Learning topic of each meeting">
        <p className="quiet" style={{ marginBottom: 14 }}>The meeting presenter shows it in the learning part of the agenda.</p>
        {topics.length ? <ul className="list">{topics.map(row => <li key={row.id}><div className="who"><h3>{longDay(row.held_on)}</h3></div><Form action={saveTopic} className="buttons topic" submit="Save" tone="small">{hidden}<input type="hidden" name="meeting" value={row.id} /><input name="topic" maxLength={300} defaultValue={row.learning_topic} placeholder="For example: asking for a clear referral" aria-label={`Topic on ${longDay(row.held_on)}`} /></Form></li>)}</ul> : <Empty>No meetings are planned.</Empty>}
      </Card>
      <Card title="Courses given out">
        {assignments.length ? <ul className="list">{assignments.map(row => <li key={row.id}><div className="who"><h3>{row.name}</h3><p>{row.title}, by {day(row.due_on)}</p></div><Tag kind={state(row)[0]}>{state(row)[1]}</Tag>{!row.finished && <Reach phone={row.phone} name={row.name} text={`Hello ${row.name}, please finish the Vmitr course “${row.title}” by ${day(row.due_on)}. You will find it under Training.`} />}<Form action={unassignCourse} className="buttons" submit="Take back" confirm="Yes, take it back" tone="plain small" quiet>{hidden}<input type="hidden" name="id" value={row.id} /></Form></li>)}</ul> : <Empty>No course has been given out yet.</Empty>}
      </Card>
      <Card title="Give a course">{courses.length ? <Form action={assignCourse} submit="Give the course" clear>{hidden}
        <Field label="Course"><select name="course" required><option value="">Choose</option>{courses.map(row => <option key={row.id} value={row.id}>{row.title}{row.job ? ` (${jobNames[row.job]})` : ''}</option>)}</select></Field>
        <Field label="Finish by"><input type="date" name="due_on" required min={today()} /></Field>
        {tick}
      </Form> : <Empty>Vmitr has not added a course yet.</Empty>}</Card>
      <Card title="Hours for a workshop or event"><Form action={addHours} submit="Add the hours" clear>{hidden}
        <Field label="Title"><input name="title" required maxLength={200} /></Field>
        <Field label="Kind"><select name="kind" defaultValue="workshop">{Object.entries(learningKinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
        <Field label="Hours for each person"><input name="hours" type="number" min={1} max={10} required defaultValue={1} /></Field>
        <Field label="Date"><input type="date" name="learned_on" required max={today()} defaultValue={today()} /></Field>
        {tick}
      </Form></Card>
      <Card title="Learning in the last six months, fewest hours first"><Table><thead><tr><th>Member</th><th className="num">Hours</th><th>Last entry</th></tr></thead><tbody>{people.map(person => <tr key={person.id}><td>{person.name}</td><td className="num">{person.hours}</td><td>{day(person.last) || '–'}</td></tr>)}</tbody></Table></Card>
    </>
  );
}
