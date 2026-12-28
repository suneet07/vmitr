import { finishLesson } from '../../../actions/network';
import { Card, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { at, load } from '@/lib/app/api';

export const metadata = { title: 'Course' };

export default async function Course({ params }) {
  const { course, lessons } = await load(at`/courses/${(await params).id}`);
  const done = lessons.filter(lesson => lesson.done).length;
  return (
    <>
      <PageHead title={course.title}><Tag kind={done === lessons.length ? 'won' : ''}>{done === lessons.length ? 'Finished' : `${done} of ${lessons.length} lessons done`}</Tag></PageHead>
      {course.about && <p className="quiet" style={{ marginBottom: 16 }}>{course.about}</p>}
      {lessons.map((lesson, index) => (
        <Card key={lesson.id} title={`${index + 1}. ${lesson.title}`} action={lesson.done && <Tag kind="won">Done</Tag>}>
          {lesson.body && <p className="said">{lesson.body}</p>}
          {lesson.video && <p style={{ marginTop: 12 }}><a className="btn plain small" href={lesson.video} target="_blank" rel="noopener">Watch the video</a></p>}
          <div style={{ marginTop: 14 }}><Form action={finishLesson} className="buttons" submit={lesson.done ? 'Not done after all' : 'Mark as done'} tone={lesson.done ? 'plain small' : 'small'} quiet><input type="hidden" name="lesson" value={lesson.id} />{lesson.done && <input type="hidden" name="undo" value="yes" />}</Form></div>
        </Card>
      ))}
    </>
  );
}
