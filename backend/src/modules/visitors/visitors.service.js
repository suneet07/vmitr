import { day, longDay, time, visitorStatus } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { env } from '../../config/env.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import { openChapter } from '../chapters/chapters.service.js';
import { tell } from '../emails/emails.service.js';
import * as meetings from '../meetings/meetings.model.js';
import * as members from '../members/members.model.js';
import * as model from './visitors.model.js';

/* For every member */

export async function forMember(me) {
  await meetings.planComing(me.chapter_id);
  const [coming, rows] = await Promise.all([meetings.coming(me.chapter_id), model.invitedBy(me.id)]);
  return { meetings: coming, rows };
}

export async function invite(me, { meeting: meetingId, visitor }) {
  const meeting = await meetings.findComing(meetingId, me.chapter_id);
  if (!meeting) throw new Invalid('Please choose a coming meeting.');
  const saved = await model.insert({ ...visitor, chapter_id: me.chapter_id, meeting_id: meeting.id, invited_by: me.id });
  if (!saved) throw new Invalid('Someone has already invited this person to that meeting.');
  const href = `${env.siteUrl}/visit/${me.chapter_slug}?invite=${saved.id}`;
  const when = `${longDay(meeting.held_on)}, ${time(meeting.start_time)}`;
  await tell('visit_invitation', visitor.email, { name: visitor.name, from: me.name, chapter: me.chapter, when, venue: meeting.venue }, { href });
  return {
    message: `${visitor.name} is on the list. Now send the invitation.`,
    share: {
      phone: visitor.phone,
      text: `Hello ${visitor.name}, I would like to invite you to our Vmitr business meeting on ${when}, ${meeting.venue}. Please confirm here: ${href}`,
    },
  };
}

/* For the leaders of a chapter */

export async function forLeaders(chapter, stage) {
  const only = Object.hasOwn(visitorStatus, stage ?? '') ? stage : null;
  await meetings.planComing(chapter.id);
  const [counts, rows, planned, people] = await Promise.all([
    model.countByStatus(chapter.id), model.ofChapter(chapter.id, only), meetings.lastPlanned(chapter.id, 8), members.activeIn(chapter.id),
  ]);
  return { stage: only, counts, rows, meetings: planned, members: people.map(({ id, name }) => ({ id, name })) };
}

export async function add(me, chapter, { meeting: meetingId, invited_by, visitor }) {
  const meeting = await meetings.findPlanned(meetingId, chapter.id);
  if (!meeting) throw new Invalid('Please choose a meeting that is still open.');
  if (invited_by && !(await members.belongsTo(chapter.id, invited_by))) throw new Invalid('Please choose a member of this chapter.');
  const saved = await model.insert({ ...visitor, chapter_id: chapter.id, meeting_id: meeting.id, invited_by, status: 'confirmed' });
  if (!saved) throw new Invalid('This phone number is already on the list for that meeting.');
  await record(me, `Added visitor ${visitor.name} for ${day(meeting.held_on)}`, chapter.id);
}

export async function move(me, chapter, id, status) {
  const visitor = await model.move(id, chapter.id, status);
  if (!visitor) throw new Invalid('That visitor was not found.');
  if (status === 'joined') await record(me, `Marked visitor ${visitor.name} as joined`, chapter.id);
}

/* For everyone, without signing in. It is limited, and gives nothing away about who is already booked. */

export async function bookingPage(slug) {
  const { id, name, venue, map_link } = await openChapter(slug);
  await meetings.planComing(id);
  const coming = await meetings.coming(id, 5);
  return { chapter: { name, venue, map_link }, meetings: coming.map(({ id, held_on, start_time }) => ({ id, held_on, start_time })) };
}

export async function book(slug, { bot, meeting: meetingId, invite: invitation, by, visitor }) {
  if (bot) return 'Thank you.';
  const chapter = await openChapter(slug);
  const meeting = await meetings.findComing(meetingId, chapter.id);
  if (!meeting) throw new Invalid('Please choose a coming meeting.');
  if (await model.bookedInLastHour(chapter.id) >= 60) {
    throw new Invalid('We are getting a lot of bookings right now. Please try again in an hour.');
  }
  const host = by ? await members.findByInviteCode(by, chapter.id) : null;
  await transaction(async db => {
    const values = { ...visitor, meeting_id: meeting.id, status: 'confirmed', consent_at: new Date() };
    /* The personal invitation becomes this booking, unless the same number is already booked for the date */
    const taken = await model.findByPhone(meeting.id, visitor.phone, db);
    if (invitation && (!taken || taken.id === invitation) && await model.acceptInvitation(invitation, chapter.id, values, db)) return;
    await model.book({ ...values, chapter_id: chapter.id, invited_by: host?.id ?? null }, db);
  });
  const when = `${longDay(meeting.held_on)} at ${time(meeting.start_time)}`;
  await tell('visit_booked', visitor.email, { name: visitor.name, chapter: chapter.name, when, venue: meeting.venue });
  return `See you on ${when}, ${meeting.venue}.`;
}
