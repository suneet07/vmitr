import { transaction } from '../../config/database.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as learning from '../learning/learning.model.js';
import * as model from './training.model.js';

/* For every member */

export const forMember = me => model.forMember(me);

export async function open(me, id) {
  const course = await model.findActive(id);
  if (!course) throw new NotFound();
  return { course, lessons: await model.lessonsFor(id, me.id) };
}

async function courseOf(lessonId) {
  const course = await model.courseOfLesson(lessonId);
  if (!course) throw new Invalid('That lesson was not found.');
  return course;
}

/* Finishing a course adds its hours to the member's learning, once */
export async function finishLesson(me, lessonId) {
  const course = await courseOf(lessonId);
  await model.markDone(lessonId, me.id);
  if (me.chapter_id && await model.isFinished(course.id, me.id)) {
    await learning.insert({
      chapter_id: me.chapter_id, member_id: me.id, kind: 'course', title: course.title, hours: course.hours,
      source: `course:${course.id}:${me.id}`,
    });
  }
}

export async function undoLesson(me, lessonId) {
  await courseOf(lessonId);
  await model.unmarkDone(lessonId, me.id);
}

/* For Vmitr admins */

export const list = () => model.all();

export async function show(id) {
  const course = await model.find(id);
  if (!course) throw new NotFound();
  return { course, lessons: await model.lessons(id) };
}

export async function create(me, values) {
  const course = await model.insert(values);
  await record(me, `Added the course ${values.title}`);
  return course;
}

export async function update(me, id, values) {
  if (!(await model.update(id, values))) throw new Invalid('That course was not found.');
  await record(me, `Changed the course ${values.title}`);
}

export const addLesson = (courseId, values) => model.insertLesson(courseId, values);
export const updateLesson = (courseId, id, values) => model.updateLesson(id, courseId, values);
export const removeLesson = (courseId, id) => model.removeLesson(id, courseId);
export const moveLessonUp = (courseId, id) => transaction(db => model.moveLessonUp(id, courseId, db));
