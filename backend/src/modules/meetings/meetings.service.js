import { addDays, day, longDay, plural, today } from '../../../../shared/format.js';
import { roleIn } from '../../../../shared/roles.js';
import { transaction } from '../../config/database.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import { isOn, tell } from '../emails/emails.service.js';
import * as goals from '../goals/goals.model.js';
import * as mentoring from '../mentoring/mentoring.service.js';
import * as news from '../news/news.model.js';
import * as settings from '../settings/settings.model.js';
import * as speakers from '../speakers/speakers.model.js';
import * as visitors from '../visitors/visitors.model.js';
import * as model from './meetings.model.js';

/* For every member */

export async function forMember(me) {
  await model.planComing(me.chapter_id);
  const [coming, past, talks, pairs] = await Promise.all([
    model.comingFor(me), model.pastFor(me), speakers.comingTalks(me.id), mentoring.forMember(me),
  ]);
  return { coming, past, talks, ...pairs };
}

async function comingMeeting(me, id) {
  const meeting = await model.findComing(id, me.chapter_id);
  if (!meeting) throw new Invalid('That meeting can no longer be changed.');
  return meeting;
}

export async function nameSubstitute(me, id, values) {
  const meeting = await comingMeeting(me, id);
  await model.saveSubstitute(meeting.id, me.id, values);
}

export async function removeSubstitute(me, id) {
  const meeting = await comingMeeting(me, id);
  await model.removeSubstitute(meeting.id, me.id);
}

/* For the leaders of a chapter */

export async function list(chapter) {
  await model.planComing(chapter.id);
  return model.listForLeaders(chapter.id);
}

async function find(chapter, id) {
  const meeting = await model.find(id, chapter.id);
  if (!meeting) throw new NotFound();
  return meeting;
}

/* Attendance and notes are only for the leaders who run meetings */
export async function show(me, chapter, id) {
  const meeting = await find(chapter, id);
  const runs = Boolean(roleIn(me, chapter, 'meetings'));
  const [members, guests, entries] = await Promise.all([
    runs ? model.roster(meeting) : [], visitors.ofMeeting(id), model.entriesByMember(meeting),
  ]);
  return { meeting: runs ? meeting : { ...meeting, notes: '' }, members, guests, entries };
}

async function openMeeting(chapter, id, db) {
  const meeting = await model.lock(id, chapter.id, db);
  if (!meeting) throw new Invalid('That meeting was not found.');
  if (meeting.status === 'submitted') throw new Invalid('This meeting is already submitted and locked.');
  return meeting;
}

const notYet = meeting => {
  if (meeting.held_on > today()) throw new Invalid('Attendance can be taken on the day of the meeting or later.');
};

/* Saves the marks that were sent, for members of this chapter only */
async function saveMarks(meeting, attendance, members, db) {
  const known = new Set(members.map(member => member.id));
  const rows = attendance.filter(row => known.has(row.member_id)).map(row => ({ ...row, meeting_id: meeting.id }));
  if (rows.length) await model.saveAttendance(rows, db);
  return rows;
}

export const saveDraft = (chapter, id, { attendance, notes }) => transaction(async db => {
  const meeting = await openMeeting(chapter, id, db);
  notYet(meeting);
  await saveMarks(meeting, attendance, await model.activeMembers(chapter.id, db), db);
  await model.update(id, { status: 'planned', notes }, db);
});

/* Submitting locks the meeting: attendance is complete, and the week's entries can no longer be changed */
export const submit = (me, chapter, id, { attendance, notes }) => transaction(async db => {
  const meeting = await openMeeting(chapter, id, db);
  notYet(meeting);
  const members = await model.activeMembers(chapter.id, db);
  const rows = await saveMarks(meeting, attendance, members, db);
  const missing = members.length - new Set(rows.map(row => row.member_id)).size;
  if (missing) throw new Invalid(`${plural(missing, 'member')} still need${missing === 1 ? 's' : ''} a mark.`);
  const unnamed = rows.find(row => row.mark === 'substitute' && !row.substitute_name);
  if (unnamed) {
    const { name } = members.find(member => member.id === unnamed.member_id);
    throw new Invalid(`Please fill in the name of ${name}’s substitute.`);
  }
  if (await model.hasEarlierDraft(meeting, db)) {
    throw new Invalid('An earlier meeting has a draft that was not submitted. Please submit that one first.');
  }
  await model.closeEntries(meeting, db);
  await model.markVisitorsMissed(id, db);
  await model.update(id, { status: 'submitted', notes, submitted_by: me.id, submitted_at: new Date() }, db);
  await record(me, `Submitted the meeting of ${day(meeting.held_on)}`, chapter.id, db);
});

export const markHoliday = (me, chapter, id, { notes }) => transaction(async db => {
  const meeting = await openMeeting(chapter, id, db);
  if (await model.hasBookedVisitors(id, db)) {
    throw new Invalid('Visitors are booked for this date. Move them to another meeting first.');
  }
  await model.clearAttendance(id, db);
  await model.update(id, { status: 'holiday', notes }, db);
  await record(me, `Marked ${day(meeting.held_on)} as a holiday`, chapter.id, db);
});

export const reopen = (me, chapter, id) => transaction(async db => {
  const meeting = await model.lock(id, chapter.id, db);
  if (!meeting || meeting.status === 'planned') throw new Invalid('That meeting is not locked.');
  if (await model.hasLaterSubmitted(meeting, db)) throw new Invalid('Only the latest submitted meeting can be unlocked.');
  await model.openEntries(meeting, db);
  await model.update(id, { status: 'planned', submitted_by: null, submitted_at: null }, db);
  await record(me, `Unlocked the meeting of ${day(meeting.held_on)}`, chapter.id, db);
});

/* One email for each active member, at most once for each meeting. Returns how many went out. */
export async function emailSummary(me, chapter, id) {
  const meeting = await model.find(id, chapter.id);
  if (meeting?.status !== 'submitted') throw new Invalid('Submit the meeting first.');
  const [now, people, [next], on] = await Promise.all([
    model.numbers(id), model.withoutSummary(meeting), model.coming(chapter.id, 1), isOn('summary'),
  ]);
  if (!people.length || !on) throw new Invalid('Everyone already has this summary, or the summary email is turned off.');
  const summary = [
    `${now.came} of ${plural(now.members, 'member')} took part`,
    plural(now.referrals, 'referral'), plural(now.meets, 'one-to-one'), plural(now.visitors, 'visitor'),
    next && `Next meeting: ${longDay(next.held_on)}`,
  ].filter(Boolean).join('\n');
  for (const person of people) {
    const values = { name: person.name, chapter: chapter.name, when: longDay(meeting.held_on), summary };
    await tell('summary', person.email, values, { href: '/dashboard', once: `summary:${id}:${person.id}` });
  }
  await record(me, `Emailed the summary of ${longDay(meeting.held_on)}`, chapter.id);
  return people.length;
}

/* Everything the presenter turns into slides, following the agenda an admin set */
export async function presentation(chapter, id) {
  const meeting = await find(chapter, id);
  const [{ agenda }, guests, members, speaker, year, week, items, running] = await Promise.all([
    settings.get(), model.guestsToPresent(id), model.membersToPresent(chapter.id), speakers.ofMeeting(id),
    model.yearNumbers(chapter.id, addDays(meeting.held_on, -365)), model.weekNumbers(chapter.id, meeting.held_on),
    news.recentFor(chapter.id), goals.ofChapter(chapter.id),
  ]);
  return {
    held_on: meeting.held_on, learning_topic: meeting.learning_topic, agenda, visitors: guests, members, speaker: speaker ?? null, year, week, news: items,
    goals: running.filter(goal => !goal.member_id),
  };
}
