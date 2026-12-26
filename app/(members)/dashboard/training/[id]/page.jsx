import { notFound } from 'next/navigation';
import { finishLesson } from '../../../actions/network';
import { Card, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Course' };

export default async function Course({ params }) {
  const me = await requireMember();
  const { id } = await params;
  const [course] = isId(id) ? await sql`select * from courses where id = ${id} and active` : [];
  if (!course) notFound();
  const lessons = await sql`select l.*, d.at as done from lessons l left join lessons_done d on d.lesson_id = l.id and d.member_id = ${me.id} where l.course_id = ${id} order by l.position`;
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
