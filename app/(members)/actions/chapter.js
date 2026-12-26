'use server';

import { revalidatePath } from 'next/cache';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, email, id, phone, Problem, text } from '@/lib/app/forms';
import { day, marks, plural, today, visitorStatus } from '@/lib/app/format';
import { entryTables } from '@/lib/app/meetings';
import { record } from '@/lib/app/people';

/* One form, three buttons: save the draft, submit and lock, or mark the week as a holiday */
export const saveMeeting = action(async form => {
  const { me, chapter } = await requireLeader(String(form.get('chapter')), 'meetings');
  const meetingId = id(form, 'meeting', 'a meeting');
  const step = choice(form, 'step', 'what to do', ['draft', 'submit', 'holiday']);
  const notes = text(form, 'notes', 'the notes', { max: 4000, optional: true });

  const message = await sql.begin(async db => {
    const [meeting] = await db`select * from meetings where id = ${meetingId} and chapter_id = ${chapter.id} for update`;
    if (!meeting) throw new Problem('That meeting was not found.');
    if (meeting.status === 'submitted') throw new Problem('This meeting is already submitted and locked.');
    if (step !== 'holiday' && meeting.held_on > today()) throw new Problem('Attendance can be taken on the day of the meeting or later.');

    if (step === 'holiday') {
      if ((await db`select from visitors where meeting_id = ${meetingId} and status in ('invited', 'confirmed') limit 1`).length) throw new Problem('Visitors are booked for this date. Move them to another meeting first.');
      await db`delete from attendance where meeting_id = ${meetingId}`;
      await db`update meetings set status = 'holiday', notes = ${notes} where id = ${meetingId}`;
      await record(me, `Marked ${day(meeting.held_on)} as a holiday`, chapter.id, db);
      return 'Marked as a holiday. It does not count towards attendance.';
    }

    const members = await db`select id, name from members where chapter_id = ${chapter.id} and status = 'active'`;
    const rows = members.flatMap(member => {
      const mark = form.get(`mark-${member.id}`);
      if (!mark) return [];
      if (!(mark in marks)) throw new Problem('Please choose a mark from the list.');
      const substitute = mark === 'substitute' ? text(form, `substitute-${member.id}`, `the name of ${member.name}’s substitute`, { max: 100, optional: step === 'draft' }) : '';
      return [{ meeting_id: meetingId, member_id: member.id, mark, substitute_name: substitute }];
    });
    if (step === 'submit' && rows.length < members.length) throw new Problem(`${plural(members.length - rows.length, 'member')} still need${members.length - rows.length === 1 ? 's' : ''} a mark.`);
    if (rows.length) await db`insert into attendance ${db(rows)} on conflict (meeting_id, member_id) do update set mark = excluded.mark, substitute_name = excluded.substitute_name`;
    await db`update meetings set status = 'planned', notes = ${notes} where id = ${meetingId}`;
    if (step === 'draft') return 'Draft saved.';

    if ((await db`select from meetings where chapter_id = ${chapter.id} and held_on < ${meeting.held_on} and status = 'planned' and exists (select from attendance where meeting_id = meetings.id) limit 1`).length) throw new Problem('An earlier meeting has a draft that was not submitted. Please submit that one first.');
    for (const [table, on] of entryTables) {
      await db`update ${db(table)} set meeting_id = ${meetingId} where chapter_id = ${chapter.id} and meeting_id is null and ${db(on)} <= ${meeting.held_on}`;
    }
    await db`update visitors set status = 'missed' where meeting_id = ${meetingId} and status in ('invited', 'confirmed')`;
    await db`update meetings set status = 'submitted', submitted_by = ${me.id}, submitted_at = now() where id = ${meetingId}`;
    await record(me, `Submitted the meeting of ${day(meeting.held_on)}`, chapter.id, db);
    return 'Submitted and locked.';
  });
  revalidatePath('/dashboard', 'layout');
  return { done: message };
});

export const reopenMeeting = action(async form => {
  const { me, chapter } = await requireLeader(String(form.get('chapter')), 'head');
  const meetingId = id(form, 'meeting', 'a meeting');
  await sql.begin(async db => {
    const [meeting] = await db`select * from meetings where id = ${meetingId} and chapter_id = ${chapter.id} for update`;
    if (!meeting || meeting.status === 'planned') throw new Problem('That meeting is not locked.');
    if ((await db`select from meetings where chapter_id = ${chapter.id} and status = 'submitted' and held_on > ${meeting.held_on} limit 1`).length) throw new Problem('Only the latest submitted meeting can be unlocked.');
    for (const [table] of entryTables) await db`update ${db(table)} set meeting_id = null where meeting_id = ${meetingId}`;
    await db`update meetings set status = 'planned', submitted_by = null, submitted_at = null where id = ${meetingId}`;
    await record(me, `Unlocked the meeting of ${day(meeting.held_on)}`, chapter.id, db);
  });
  revalidatePath('/dashboard', 'layout');
  return { done: 'Unlocked. Submit it again when it is right.' };
});

export const moveVisitor = action(async form => {
  const { me, chapter } = await requireLeader(String(form.get('chapter')), 'visitors');
  const status = choice(form, 'status', 'a stage', Object.keys(visitorStatus));
  const [saved] = await sql`update visitors set status = ${status} where id = ${id(form, 'id', 'the visitor')} and chapter_id = ${chapter.id} returning name`;
  if (!saved) throw new Problem('That visitor was not found.');
  if (status === 'joined') await record(me, `Marked visitor ${saved.name} as joined`, chapter.id);
  revalidatePath('/dashboard', 'layout');
  return { done: 'Saved' };
});

export const addVisitor = action(async form => {
  const { me, chapter } = await requireLeader(String(form.get('chapter')), 'visitors');
  const [meeting] = await sql`select id, held_on from meetings where id = ${id(form, 'meeting', 'a meeting')} and chapter_id = ${chapter.id} and status = 'planned'`;
  if (!meeting) throw new Problem('Please choose a meeting that is still open.');
  const by = id(form, 'invited_by', 'who invited them', { optional: true });
  if (by && !(await sql`select from members where id = ${by} and chapter_id = ${chapter.id}`).length) throw new Problem('Please choose a member of this chapter.');
  const visitor = {
    name: text(form, 'name', 'the visitor’s name', { max: 100 }),
    company: text(form, 'company', 'the business', { optional: true }),
    business_type: text(form, 'business_type', 'the type of business', { max: 100, optional: true }),
    phone: phone(form, 'phone'),
    email: email(form, 'email', { optional: true }),
  };
  const [saved] = await sql`insert into visitors ${sql({ ...visitor, chapter_id: chapter.id, meeting_id: meeting.id, invited_by: by, status: 'confirmed' })} on conflict do nothing returning id`;
  if (!saved) throw new Problem('This phone number is already on the list for that meeting.');
  await record(me, `Added visitor ${visitor.name} for ${day(meeting.held_on)}`, chapter.id);
  revalidatePath('/dashboard', 'layout');
  return { done: `${visitor.name} is on the list.` };
});
