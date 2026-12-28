import { day, plural } from '../../../../shared/format.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import { tell } from '../emails/emails.service.js';
import * as meetings from '../meetings/meetings.model.js';
import * as members from '../members/members.model.js';
import * as model from './education.model.js';

export async function show(chapter) {
  await meetings.planComing(chapter.id);
  const [people, assignments, courses, topics] = await Promise.all([
    model.members(chapter.id), model.assignments(chapter.id), model.courses(), model.topics(chapter.id),
  ]);
  return { people, assignments, courses, topics };
}

/* Gives a course to people and tells those who did not have it yet */
async function assign(me, courseId, people, dueOn, chapterId) {
  const course = await model.findCourse(courseId);
  if (!course) throw new Invalid('Please choose a course that has a lesson.');
  if (!people.length) throw new Invalid('Please choose at least one member.');
  const saved = await model.assign(people.map(person => ({
    course_id: course.id, member_id: person.id, due_on: dueOn, assigned_by: me.id,
  })));
  const fresh = new Set(saved.filter(row => row.is_new).map(row => row.member_id));
  for (const person of people.filter(({ id }) => fresh.has(id))) {
    await tell('training', person.email, { name: person.name, course: course.title, when: day(dueOn) }, { href: `/dashboard/training/${course.id}` });
  }
  await record(me, `Gave the course ${course.title} to ${plural(people.length, 'member')}`, chapterId);
  return people.length;
}

/* People of this chapter only, whoever was ticked */
async function chosen(chapter, ids) {
  const wanted = new Set(ids);
  return (await members.activeIn(chapter.id)).filter(person => wanted.has(person.id));
}

export const assignInChapter = async (me, chapter, { course, members: ids, due_on: dueOn }) =>
  assign(me, course, await chosen(chapter, ids), dueOn, chapter.id);

export const assignEverywhere = async (me, course, { chapter, job, due_on: dueOn }) =>
  assign(me, course, await model.everyone({ chapter, job }), dueOn, chapter);

export const unassign = (chapter, id) => model.unassign(id, chapter.id);

export async function saveTopic(chapter, id, topic) {
  if (!(await model.saveTopic(id, chapter.id, topic))) throw new Invalid('That meeting can no longer be changed.');
}

/* Hours for everyone who came to a workshop, written down once by the coordinator */
export async function addHours(me, chapter, { members: ids, ...values }) {
  const people = await chosen(chapter, ids);
  if (!people.length) throw new Invalid('Please tick at least one member.');
  await model.addHours(people.map(person => ({ ...values, chapter_id: chapter.id, member_id: person.id })));
  await record(me, `Added ${plural(values.hours, 'learning hour')} for ${plural(people.length, 'member')}: ${values.title}`, chapter.id);
}
