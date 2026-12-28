import { saveCourse } from '@/app/(members)/actions/office';
import { jobNames } from '@/lib/app/format';
import { Field } from './Bits';
import Form from './Form';

export default function CourseForm({ course }) {
  return (
    <Form action={saveCourse} submit={course ? 'Save' : 'Add the course'}>
      {course && <input type="hidden" name="id" value={course.id} />}
      <Field label="Title"><input name="title" required maxLength={120} defaultValue={course?.title} /></Field>
      <Field label="Learning hours"><input name="hours" type="number" min={1} max={10} required defaultValue={course?.hours ?? 1} /></Field>
      <Field label="Prepares for"><select name="job" defaultValue={course?.job ?? ''}><option value="">Every member</option>{Object.entries(jobNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
      <Field label="In one line"><input name="about" maxLength={500} defaultValue={course?.about} /></Field>
      {course && <label className="tick wide"><input type="checkbox" name="active" value="yes" defaultChecked={course.active} />Members can see it</label>}
    </Form>
  );
}
