'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin, requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, date, id, Problem, text, whole } from '@/lib/app/forms';
import { addDays, goalKinds, longDay, monthYear } from '@/lib/app/format';
import { tell } from '@/lib/app/mail';
import { weeks } from '@/lib/app/mentoring';
import { record } from '@/lib/app/people';
import { reviewNumbers } from '@/lib/app/review';
import { sendSummary } from '@/lib/app/summary';

const refresh = () => revalidatePath('/dashboard', 'layout');
const lead = (form, job) => requireLeader(String(form.get('chapter')), job);
const memberOf = async (chapter, memberId) => {
  const [person] = await sql`select id, name, email from members where id = ${memberId} and chapter_id = ${chapter.id} and status = 'active'`;
  if (!person) throw new Problem('Please choose an active member of this chapter.');
  return person;
};

export const saveGoal = action(async form => {
  const { me, chapter } = await lead(form, 'growth');
  const who = String(form.get('member') ?? '');
  const goal = { chapter_id: chapter.id, kind: choice(form, 'kind', 'what to count', Object.keys(goalKinds)), target: whole(form, 'target', 'the target', 1, 10000), from_on: date(form, 'from_on', 'the start'), to_on: date(form, 'to_on', 'the end') };
  if (goal.to_on <= goal.from_on) throw new Problem('The end should come after the start.');
  if (goal.to_on > addDays(goal.from_on, 190)) throw new Problem('A goal can run for up to six months.');
  const people = who === 'each' ? (await sql`select id from members where chapter_id = ${chapter.id} and status = 'active'`).map(row => row.id) : [who ? (await memberOf(chapter, id(form, 'member', 'a member'))).id : null];
  if (!people.length) throw new Problem('The chapter has no active members yet.');
  await sql`insert into goals ${sql(people.map(member_id => ({ ...goal, member_id })))}`;
  await record(me, `Set a goal: ${goal.target} ${goalKinds[goal.kind].toLowerCase()}${who === 'each' ? ' for each member' : ''}`, chapter.id);
  refresh();
  return { done: 'Goal set.' };
});

export const removeGoal = action(async form => {
  const { chapter } = await lead(form, 'growth');
  await sql`delete from goals where id = ${id(form, 'id', 'the goal')} and chapter_id = ${chapter.id}`;
  refresh();
  return {};
});

export const saveSpeaker = action(async form => {
  const { chapter } = await lead(form, 'growth');
  const meetingId = id(form, 'meeting', 'a meeting');
  const [meeting] = await sql`select id, held_on from meetings where id = ${meetingId} and chapter_id = ${chapter.id} and status = 'planned' and held_on >= india_today()`;
  if (!meeting) throw new Problem('Please choose a coming meeting.');
  const memberId = id(form, 'member', 'a member', { optional: true });
  if (!memberId) {
    await sql`delete from speakers where meeting_id = ${meetingId}`;
  } else {
    const person = await memberOf(chapter, memberId);
    const [before] = await sql`select member_id from speakers where meeting_id = ${meetingId}`;
    const topic = text(form, 'topic', 'the topic', { max: 150, optional: true });
    if (before?.member_id === person.id) await sql`update speakers set topic = ${topic} where meeting_id = ${meetingId}`;
    else {
      await sql`insert into speakers ${sql({ meeting_id: meetingId, member_id: person.id, topic })} on conflict (meeting_id) do update set member_id = excluded.member_id, topic = excluded.topic, status = 'asked'`;
      await tell('speaker', person.email, { name: person.name, when: longDay(meeting.held_on) }, { href: '/dashboard/meetings' });
    }
  }
  refresh();
  return { done: 'Saved.' };
});

export const startMentoring = action(async form => {
  const { me, chapter } = await lead(form, 'joining');
  const mentee = await memberOf(chapter, id(form, 'mentee', 'the new member'));
  const mentor = await memberOf(chapter, id(form, 'mentor', 'the mentor'));
  if (mentee.id === mentor.id) throw new Problem('Please choose two different members.');
  await sql`insert into mentoring ${sql({ chapter_id: chapter.id, mentee_id: mentee.id, mentor_id: mentor.id })} on conflict (mentee_id) do update set mentor_id = excluded.mentor_id`;
  for (const [person, other] of [[mentee, mentor], [mentor, mentee]]) await tell('mentoring', person.email, { name: person.name, mentor: other.name, week: 1, task: weeks[0] }, { href: '/dashboard/meetings', once: `mentoring:${mentee.id}:${person.id}:1` });
  await record(me, `Made ${mentor.name} the mentor of ${mentee.name}`, chapter.id);
  refresh();
  return { done: 'Saved.' };
});

export const stopMentoring = action(async form => {
  const { chapter } = await lead(form, 'joining');
  await sql`delete from mentoring where id = ${id(form, 'id', 'the mentoring')} and chapter_id = ${chapter.id}`;
  refresh();
  return {};
});

/* The chapter's public page and news. News for all of Vmitr has no chapter and is written by an admin. */
export const saveAbout = action(async form => {
  const { me, chapter } = await lead(form, 'page');
  await sql`update chapters set about = ${text(form, 'about', 'the text', { max: 3000, optional: true })} where id = ${chapter.id}`;
  await record(me, 'Changed the chapter’s public page', chapter.id);
  refresh();
  return { done: 'Saved. The public page shows it now.' };
});

export const saveNews = action(async form => {
  const wide = !form.get('chapter');
  const { me, chapter } = wide ? { me: await requireAdmin(), chapter: { id: null } } : await lead(form, 'page');
  const newsId = id(form, 'id', 'the news', { optional: true });
  if (form.get('step') === 'delete') {
    await sql`delete from news where id = ${newsId} and chapter_id is not distinct from ${chapter.id}`;
  } else {
    const values = { title: text(form, 'title', 'the title', { max: 150 }), body: text(form, 'body', 'the text', { max: 4000 }), is_public: form.get('is_public') === 'yes' };
    if (newsId) await sql`update news set ${sql(values)} where id = ${newsId} and chapter_id is not distinct from ${chapter.id}`;
    else await sql`insert into news ${sql({ ...values, chapter_id: chapter.id })}`;
    await record(me, `${newsId ? 'Changed' : 'Published'} the news “${values.title}”`, chapter.id);
  }
  refresh();
  return { done: 'Saved.' };
});

/* The monthly review. Its numbers fill in by themselves until it is closed; then they are kept as they were. */
export const saveReview = action(async form => {
  const { me, chapter } = await lead(form, 'head');
  const month = date(form, 'month', 'the month').slice(0, 8) + '01';
  const step = choice(form, 'step', 'what to do', ['save', 'close', 'open']);
  const words = { went_well: text(form, 'went_well', 'what went well', { max: 2000, optional: true }), to_improve: text(form, 'to_improve', 'what to improve', { max: 2000, optional: true }), next_steps: text(form, 'next_steps', 'the next steps', { max: 2000, optional: true }) };
  if (step === 'open') {
    await sql`update reviews set numbers = null, closed_by = null, closed_at = null where chapter_id = ${chapter.id} and month = ${month}`;
  } else {
    const closing = step === 'close' ? { numbers: sql.json(await reviewNumbers(chapter.id, month)), closed_by: me.id, closed_at: new Date() } : {};
    const row = { chapter_id: chapter.id, month, ...words, ...closing };
    const [saved] = await sql`insert into reviews ${sql(row)} on conflict (chapter_id, month) do update set ${sql({ ...words, ...closing })} where reviews.closed_at is null returning month`;
    if (!saved) throw new Problem('This review is already closed.');
  }
  if (step !== 'save') await record(me, `${step === 'close' ? 'Closed' : 'Opened again'} the review of ${monthYear(month)}`, chapter.id);
  refresh();
  return { done: { save: 'Saved.', close: 'Closed. Its numbers will not change any more.', open: 'Open again.' }[step] };
});

export const emailSummary = action(async form => {
  const { me, chapter } = await lead(form, 'meetings');
  const meetingId = id(form, 'meeting', 'a meeting');
  const [meeting] = await sql`select * from meetings where id = ${meetingId} and chapter_id = ${chapter.id} and status = 'submitted'`;
  if (!meeting) throw new Problem('Submit the meeting first.');
  const count = await sendSummary(meeting, chapter);
  if (!count) throw new Problem('Everyone already has this summary, or the summary email is turned off.');
  await record(me, `Emailed the summary of ${longDay(meeting.held_on)}`, chapter.id);
  return { done: `The summary went to ${count} members.` };
});
