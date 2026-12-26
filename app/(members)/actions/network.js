'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireChapterMember, requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, date, id, Problem, text, whole } from '@/lib/app/forms';
import { learningKinds, longDay, time, today } from '@/lib/app/format';
import { ask, dailyQuestions, helperReady, ownFacts } from '@/lib/app/helper';
import { tell } from '@/lib/app/mail';
import { withTax } from '@/lib/app/money';

const someone = async (me, memberId) => {
  const [other] = await sql`select id, name, email, chapter_id from members where id = ${memberId} and status = 'active' and id <> ${me.id}`;
  if (!other) throw new Problem('Please choose another active member.');
  return other;
};
const refresh = () => revalidatePath('/dashboard', 'layout');

/* Testimonials */
export const askTestimonial = action(async form => {
  const me = await requireMember();
  const other = await someone(me, id(form, 'member', 'a member'));
  const [asked] = await sql`insert into testimonials (from_id, to_id) values (${other.id}, ${me.id}) on conflict do nothing returning id`;
  if (!asked) throw new Problem(`You already asked ${other.name}, or have a testimonial from them.`);
  await tell('testimonial_asked', other.email, { name: other.name, from: me.name }, { href: '/dashboard/testimonials' });
  refresh();
  return { done: `${other.name} will see your request.` };
});

export const writeTestimonial = action(async form => {
  const me = await requireMember();
  const other = await someone(me, id(form, 'member', 'a member'));
  const words = text(form, 'text', 'the testimonial', { max: 2000 });
  const [earlier] = await sql`select text from testimonials where from_id = ${me.id} and to_id = ${other.id}`;
  await sql`insert into testimonials ${sql({ from_id: me.id, to_id: other.id, text: words })} on conflict (from_id, to_id) do update set text = excluded.text, created_at = now()`;
  if (!earlier?.text) await tell('testimonial', other.email, { name: other.name, from: me.name }, { href: '/dashboard/testimonials?view=received' });
  refresh();
  return { done: `Saved on ${other.name}’s page.` };
});

export const showTestimonial = action(async form => {
  const me = await requireMember();
  await sql`update testimonials set shown = ${form.get('shown') === 'yes'} where id = ${id(form, 'id', 'the testimonial')} and to_id = ${me.id}`;
  refresh();
  return {};
});

export const removeTestimonial = action(async form => {
  const me = await requireMember();
  await sql`delete from testimonials where id = ${id(form, 'id', 'the testimonial')} and from_id = ${me.id}`;
  refresh();
  return {};
});

/* Connections with members of other chapters */
export const connect = action(async form => {
  const me = await requireChapterMember();
  const other = await someone(me, id(form, 'member', 'a member'));
  if (other.chapter_id === me.chapter_id) throw new Problem('You are already connected, because you are in the same chapter.');
  const [asked] = await sql`insert into connections ${sql({ asked_by: me.id, asked: other.id })} on conflict do nothing returning asked`;
  if (!asked) throw new Problem('There is already a request between you two.');
  await tell('connection', other.email, { name: other.name, from: me.name, chapter: me.chapter }, { href: '/dashboard/connections' });
  refresh();
  return { done: 'Request sent.' };
});

export const answerConnection = action(async form => {
  const me = await requireMember();
  const other = id(form, 'member', 'a member');
  if (choice(form, 'answer', 'an answer', ['yes', 'no']) === 'yes') await sql`update connections set accepted = true where asked_by = ${other} and asked = ${me.id}`;
  else await sql`delete from connections where (asked_by = ${other} and asked = ${me.id}) or (asked_by = ${me.id} and asked = ${other})`;
  refresh();
  return {};
});

/* Learning hours */
export const saveLearning = action(async form => {
  const me = await requireChapterMember();
  await sql`insert into learning ${sql({
    chapter_id: me.chapter_id, member_id: me.id, kind: choice(form, 'kind', 'the kind of learning', Object.keys(learningKinds)),
    title: text(form, 'title', 'what you learned from'), hours: whole(form, 'hours', 'the hours', 1, 10), learned_on: date(form, 'learned_on', 'the learning', { past: true }),
  })}`;
  refresh();
  return { done: 'Added.' };
});

export const removeLearning = action(async form => {
  const me = await requireChapterMember();
  const [gone] = await sql`delete from learning where id = ${id(form, 'id', 'the entry')} and member_id = ${me.id} and meeting_id is null and source is null returning id`;
  if (!gone) throw new Problem('This entry was closed with a weekly meeting, or was added by Vmitr.');
  refresh();
  return {};
});

/* Events */
export const bookEvent = action(async form => {
  const me = await requireMember();
  const eventId = id(form, 'event', 'an event');
  const event = await sql.begin(async db => {
    const [row] = await db`select * from events where id = ${eventId} and not cancelled and held_on >= india_today() and (chapter_id is null or chapter_id = ${me.chapter_id}) for update`;
    if (!row) throw new Problem('This event can no longer be booked.');
    const [{ taken }] = await db`select count(*)::int as taken from bookings where event_id = ${row.id}`;
    if (row.seats && taken >= row.seats) throw new Problem('Sorry, this event is full.');
    const [booking] = await db`insert into bookings ${db({ event_id: row.id, member_id: me.id })} on conflict do nothing returning id`;
    if (!booking) throw new Problem('You already have a place.');
    if (row.price) await db`insert into payments ${db({ kind: 'event', member_id: me.id, booking_id: booking.id, chapter_id: row.chapter_id ?? me.chapter_id, label: `Event: ${row.title}`, ...(await withTax(row.price)) })}`;
    return row;
  });
  await tell('booking', me.email, { name: me.name, event: event.title, when: `${longDay(event.held_on)}, ${time(event.start_time)}`, venue: event.place }, { href: '/dashboard/events' });
  refresh();
  return { done: 'Your place is booked.' };
});

export const cancelBooking = action(async form => {
  const me = await requireMember();
  await sql.begin(async db => {
    const [booking] = await db`select b.id from bookings b join events e on e.id = b.event_id where b.event_id = ${id(form, 'event', 'an event')} and b.member_id = ${me.id} and e.held_on >= ${today()} for update of b`;
    if (!booking) throw new Problem('That booking was not found.');
    if ((await db`select from payments where booking_id = ${booking.id} and status = 'paid'`).length) throw new Problem('You already paid for this event. Please ask Vmitr to cancel it.');
    await db`update payments set status = 'cancelled' where booking_id = ${booking.id} and status = 'due'`;
    await db`delete from bookings where id = ${booking.id}`;
  });
  refresh();
  return {};
});

/* The contact card can be opened by anyone with its link, once the member allows it */
export const saveCard = action(async form => {
  const me = await requireMember();
  await sql`update members set card_public = ${form.get('card_public') === 'yes'} where id = ${me.id}`;
  refresh();
  return { done: 'Saved.' };
});

export const giveFeedback = action(async form => {
  const me = await requireMember();
  await sql`insert into feedback ${sql({ member_id: me.id, score: whole(form, 'score', 'a score', 1, 5), comment: text(form, 'comment', 'the comment', { max: 1000, optional: true }) })}`;
  return { done: 'Thank you. Vmitr reads every answer.' };
});

export const answerSpeaking = action(async form => {
  const me = await requireChapterMember();
  const status = choice(form, 'status', 'an answer', ['confirmed', 'declined']);
  const topic = text(form, 'topic', 'your topic', { max: 150, optional: status === 'declined' });
  const [saved] = await sql`update speakers s set status = ${status}, topic = ${topic} from meetings m where m.id = s.meeting_id and s.meeting_id = ${id(form, 'meeting', 'the meeting')} and s.member_id = ${me.id} and m.status = 'planned' returning s.meeting_id`;
  if (!saved) throw new Problem('That date is no longer yours.');
  refresh();
  return { done: 'Saved.' };
});

export const tickMentoring = action(async form => {
  const me = await requireChapterMember();
  const weeks = form.getAll('week').map(Number).filter(week => Number.isInteger(week) && week >= 1 && week <= 8);
  await sql`update mentoring set done = ${weeks} where id = ${id(form, 'id', 'the mentoring')} and (mentor_id = ${me.id} or mentee_id = ${me.id})`;
  refresh();
  return { done: 'Saved.' };
});

/* Groups */
export const saveGroup = action(async form => {
  const me = await requireMember();
  const values = { name: text(form, 'name', 'the name', { max: 80 }), about: text(form, 'about', 'what it is about', { max: 500, optional: true }), is_open: form.get('is_open') !== 'no' };
  const groupId = id(form, 'id', 'the group', { optional: true });
  let saved;
  try {
    saved = await sql.begin(async db => {
      if (groupId) return (await db`update groups g set ${db(values)} where id = ${groupId} and exists (select from group_members where group_id = g.id and member_id = ${me.id} and is_owner) returning id`)[0];
      const [group] = await db`insert into groups ${db({ ...values, created_by: me.id })} returning id`;
      await db`insert into group_members ${db({ group_id: group.id, member_id: me.id, state: 'in', is_owner: true })}`;
      return group;
    });
  } catch (error) {
    throw error.code === '23505' ? new Problem('A group with that name already exists.') : error;
  }
  if (!saved) throw new Problem('Only the owner can change this group.');
  redirect(`/dashboard/groups/${saved.id}`);
});

export const joinGroup = action(async form => {
  const me = await requireMember();
  const [group] = await sql`select id, is_open from groups where id = ${id(form, 'id', 'the group')}`;
  if (!group) throw new Problem('That group was not found.');
  if (form.get('step') === 'leave') {
    const [gone] = await sql`delete from group_members where group_id = ${group.id} and member_id = ${me.id} and not is_owner returning group_id`;
    if (!gone) throw new Problem('The owner cannot leave the group, but can delete it.');
  } else {
    /* An invited person joins at once; a closed group asks its owner first */
    await sql`insert into group_members ${sql({ group_id: group.id, member_id: me.id, state: group.is_open ? 'in' : 'asked' })} on conflict (group_id, member_id) do update set state = 'in' where group_members.state = 'invited'`;
  }
  refresh();
  return {};
});

const owned = async (form, me) => {
  const [group] = await sql`select g.id, g.name from groups g where id = ${id(form, 'id', 'the group')} and (${me.is_admin} or exists (select from group_members where group_id = g.id and member_id = ${me.id} and is_owner))`;
  if (!group) throw new Problem('Only the owner of the group can do that.');
  return group;
};

export const manageGroup = action(async form => {
  const me = await requireMember();
  const group = await owned(form, me);
  const step = choice(form, 'step', 'what to do', ['invite', 'accept', 'remove', 'delete']);
  if (step === 'delete') {
    await sql`delete from groups where id = ${group.id}`;
    redirect('/dashboard/groups');
  }
  const other = await someone(me, id(form, 'member', 'a member'));
  if (step === 'invite') await sql`insert into group_members ${sql({ group_id: group.id, member_id: other.id, state: 'invited' })} on conflict (group_id, member_id) do update set state = 'in' where group_members.state = 'asked'`;
  if (step === 'accept') await sql`update group_members set state = 'in' where group_id = ${group.id} and member_id = ${other.id}`;
  if (step === 'remove') await sql`delete from group_members where group_id = ${group.id} and member_id = ${other.id} and not is_owner`;
  refresh();
  return { done: step === 'invite' ? `${other.name} is invited.` : 'Saved.' };
});

export const writePost = action(async form => {
  const me = await requireMember();
  const group = id(form, 'id', 'the group');
  if (!(await sql`select from group_members where group_id = ${group} and member_id = ${me.id} and state = 'in'`).length) throw new Problem('Join the group first.');
  await sql`insert into posts ${sql({ group_id: group, member_id: me.id, body: text(form, 'body', 'your message', { max: 3000 }) })}`;
  refresh();
  return { done: 'Posted.' };
});

export const removePost = action(async form => {
  const me = await requireMember();
  await sql`delete from posts p where id = ${id(form, 'id', 'the message')} and (member_id = ${me.id} or ${me.is_admin} or exists (select from group_members where group_id = p.group_id and member_id = ${me.id} and is_owner))`;
  refresh();
  return {};
});

/* Private messages. An email goes out for the first unread one from each person, once a day. */
export const sendMessage = action(async form => {
  const me = await requireMember();
  const other = await someone(me, id(form, 'to', 'a member'));
  const [{ count }] = await sql`select count(*)::int from messages where from_id = ${me.id} and at > now() - interval '1 hour'`;
  if (count >= 60) throw new Problem('That is a lot of messages in one hour. Please try again later.');
  await sql`insert into messages ${sql({ from_id: me.id, to_id: other.id, body: text(form, 'body', 'your message', { max: 3000 }) })}`;
  await tell('message', other.email, { name: other.name, from: me.name }, { href: `/dashboard/messages/${me.id}`, once: `message:${me.id}:${other.id}:${today()}` });
  refresh();
  return { done: 'Sent.' };
});

/* Training */
export const finishLesson = action(async form => {
  const me = await requireMember();
  const lesson = id(form, 'lesson', 'the lesson');
  const [course] = await sql`select c.* from lessons l join courses c on c.id = l.course_id where l.id = ${lesson} and c.active`;
  if (!course) throw new Problem('That lesson was not found.');
  if (form.get('undo')) {
    await sql`delete from lessons_done where lesson_id = ${lesson} and member_id = ${me.id}`;
  } else {
    await sql`insert into lessons_done ${sql({ lesson_id: lesson, member_id: me.id })} on conflict do nothing`;
    const [left] = await sql`select from lessons l where course_id = ${course.id} and not exists (select from lessons_done where lesson_id = l.id and member_id = ${me.id}) limit 1`;
    /* Finishing a course adds its hours to the member's learning, once */
    if (!left && me.chapter_id) await sql`insert into learning ${sql({ chapter_id: me.chapter_id, member_id: me.id, kind: 'course', title: course.title, hours: course.hours, source: `course:${course.id}:${me.id}` })} on conflict do nothing`;
  }
  refresh();
  return {};
});

export const askHelper = action(async form => {
  const me = await requireChapterMember();
  const question = text(form, 'question', 'your question', { max: 1000 });
  if (!helperReady) throw new Problem('Questions are not switched on yet. The suggestions above come from your own numbers.');
  const [{ count }] = await sql`select count(*)::int from helper_questions where member_id = ${me.id} and at > now() - interval '1 day'`;
  if (count >= dailyQuestions) throw new Problem(`You can ask ${dailyQuestions} questions a day. Please come back tomorrow.`);
  await sql`insert into helper_questions (member_id) values (${me.id})`;
  const answer = await ask(me, await ownFacts(me), question);
  if (answer.error) throw new Problem(answer.error);
  return { done: answer.text };
});
