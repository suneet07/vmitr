import { assignEverywhere } from '../../../../actions/care';
import { saveLesson } from '../../../../actions/office';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import CourseForm from '@/components/app/CourseForm';
import Form from '@/components/app/Form';
import Sure from '@/components/app/Sure';
import { at, load } from '@/lib/app/api';
import { jobNames, today } from '@/lib/app/format';

export const metadata = { title: 'Course' };

export default async function EditCourse({ params }) {
  const { id } = await params;
  const [{ course, lessons }, { chapters }] = await Promise.all([load(at`/admin/courses/${id}`), load('/admin/members/options')]);
  const form = (lesson, index) => (
    <Form action={saveLesson} clear={!lesson}><input type="hidden" name="course" value={id} />{lesson && <input type="hidden" name="id" value={lesson.id} />}
      <Field label="Title"><input name="title" required maxLength={150} defaultValue={lesson?.title} /></Field>
      <Field label="Video link (optional)"><input name="video" defaultValue={lesson?.video} placeholder="https://" /></Field>
      <Field label="Text" wide><textarea name="body" rows={8} maxLength={20000} defaultValue={lesson?.body} /></Field>
      <div className="buttons"><button className="btn">{lesson ? 'Save' : 'Add the lesson'}</button>{index > 0 && <button className="btn plain" name="step" value="up" formNoValidate>Move up</button>}{lesson && <Sure className="btn plain" yes="Yes, delete it" name="step" value="delete" formNoValidate>Delete</Sure>}</div>
    </Form>
  );
  return (
    <>
      <PageHead title={course.title} />
      <Card title="Lessons">{lessons.length ? <ul className="list">{lessons.map((lesson, index) => <li key={lesson.id}><details className="who"><summary><strong>{index + 1}. {lesson.title}</strong></summary>{form(lesson, index)}</details></li>)}</ul> : <Empty>Members see the course once it has a lesson.</Empty>}</Card>
      <Card title="Add a lesson">{form()}</Card>
      {lessons.length > 0 && <Card title="Give this course to people"><Form action={assignEverywhere} submit="Give the course" clear><input type="hidden" name="id" value={id} />
        <Field label="Chapter"><select name="to"><option value="">Every chapter</option>{chapters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <Field label="Who"><select name="job"><option value="">Every member</option>{Object.entries(jobNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
        <Field label="Finish by" hint="Each person gets one email about it."><input type="date" name="due_on" required min={today()} /></Field>
      </Form></Card>}
      <Card title="About the course"><CourseForm course={course} /></Card>
    </>
  );
}
