import { longDay } from '../../../../shared/format.js';
import { Invalid } from '../../utils/errors.js';
import { tell } from '../emails/emails.service.js';
import * as meetings from '../meetings/meetings.model.js';
import { memberOf } from '../members/members.service.js';
import * as model from './speakers.model.js';

export async function answer(me, meetingId, values) {
  if (!(await model.answer(meetingId, me.id, values))) throw new Invalid('That date is no longer yours.');
}

export async function plan(chapter) {
  await meetings.planComing(chapter.id);
  const [dates, people] = await Promise.all([model.plan(chapter.id), model.candidates(chapter.id)]);
  return { meetings: dates, people };
}

/* A new speaker is asked by email. Changing only the topic asks no one again. */
export async function save(chapter, meetingId, { member, topic }) {
  const meeting = await meetings.findComing(meetingId, chapter.id);
  if (!meeting) throw new Invalid('Please choose a coming meeting.');
  if (!member) return model.remove(meetingId);
  const person = await memberOf(chapter, member);
  const before = await model.find(meetingId);
  if (before?.member_id === person.id) return model.saveTopic(meetingId, topic);
  await model.ask(meetingId, person.id, topic);
  await tell('speaker', person.email, { name: person.name, when: longDay(meeting.held_on) }, { href: '/dashboard/meetings' });
}
