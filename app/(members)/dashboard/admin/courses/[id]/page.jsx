import { saveLesson } from '../../../../actions/office';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import CourseForm from '@/components/app/CourseForm';
import Form from '@/components/app/Form';
import { at, load } from '@/lib/app/api';

export const metadata = { title: 'Course' };

export default async function EditCourse({ params }) {
  const { id } = await params;
  const { course, lessons } = await load(at`/admin/courses/${id}`);
  const form = (lesson, index) => (
    <Form action={saveLesson} clear={!lesson}><input type="hidden" name="course" value={id} />{lesson && <input type="hidden" name="id" value={lesson.id} />}
      <Field label="Title"><input name="title" required maxLength={150} defaultValue={lesson?.title} /></Field>
      <Field label="Video link (optional)"><input name="video" defaultValue={lesson?.video} placeholder="https://" /></Field>
      <Field label="Text" wide><textarea name="body" rows={8} maxLength={20000} defaultValue={lesson?.body} /></Field>
      <div className="buttons"><button className="btn">{lesson ? 'Save' : 'Add the lesson'}</button>{index > 0 && <button className="btn plain" name="step" value="up" formNoValidate>Move up</button>}{lesson && <button className="btn plain" name="step" value="delete" formNoValidate>Delete</button>}</div>
    </Form>
  );
  return (
    <>
      <PageHead title={course.title} />
      <Card title="Lessons">{lessons.length ? <ul className="list">{lessons.map((lesson, index) => <li key={lesson.id}><details className="who"><summary><strong>{index + 1}. {lesson.title}</strong></summary>{form(lesson, index)}</details></li>)}</ul> : <Empty>Members see the course once it has a lesson.</Empty>}</Card>
      <Card title="Add a lesson">{form()}</Card>
      <Card title="About the course"><CourseForm course={course} /></Card>
    </>
  );
}
