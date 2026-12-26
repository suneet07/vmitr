'use server';

import { sql } from '@/lib/app/db';
import { action, email, id, isId, phone, Problem, text } from '@/lib/app/forms';
import { longDay, time } from '@/lib/app/format';
import { send } from '@/lib/app/mail';

/* The public form for visiting a meeting. No sign-in, so it is limited and gives nothing away about who is already booked. */
export const bookVisit = action(async form => {
  if (form.get('website')) return { done: 'Thank you.' }; /* a hidden field that only bots fill in */
  const [chapter] = await sql`select id, name from chapters where slug = ${String(form.get('chapter'))} and active`;
  const meetingId = id(form, 'meeting', 'a date');
  const [meeting] = chapter ? await sql`select * from meetings where id = ${meetingId} and chapter_id = ${chapter.id} and status = 'planned' and held_on >= india_today()` : [];
  if (!meeting) throw new Problem('Please choose a coming meeting.');
  if (form.get('consent') !== 'yes') throw new Problem('Please read and accept the privacy notice.');
  const visitor = {
    name: text(form, 'name', 'your name', { max: 100 }),
    company: text(form, 'company', 'your business name'),
    business_type: text(form, 'business_type', 'what your business does', { max: 100 }),
    phone: phone(form, 'phone'),
    email: email(form, 'email', { optional: true }),
  };
  const [{ count }] = await sql`select count(*)::int from visitors where chapter_id = ${chapter.id} and created_at > now() - interval '1 hour'`;
  if (count >= 60) throw new Problem('We are getting a lot of bookings right now. Please try again in an hour.');

  const invitation = form.get('invite');
  const code = String(form.get('by') ?? '');
  const [host] = code ? await sql`select id from members where invite_code = ${code} and chapter_id = ${chapter.id} and status = 'active'` : [];
  await sql.begin(async db => {
    const now = { ...visitor, meeting_id: meeting.id, status: 'confirmed', consent_at: new Date() };
    /* The personal invitation becomes this booking, unless the same number is already booked for the date */
    const [taken] = await db`select id from visitors where meeting_id = ${meeting.id} and phone = ${visitor.phone}`;
    if (isId(invitation) && (!taken || taken.id === invitation)) {
      const [updated] = await db`update visitors set ${db(now)} where id = ${invitation} and chapter_id = ${chapter.id} and status = 'invited' returning id`;
      if (updated) return;
    }
    await db`insert into visitors ${db({ ...now, chapter_id: chapter.id, invited_by: host?.id ?? null })}
      on conflict (meeting_id, phone) do update set status = 'confirmed', consent_at = now() where visitors.status = 'invited'`;
  });
  const when = `${longDay(meeting.held_on)} at ${time(meeting.start_time)}`;
  await send(visitor.email, 'Your visit to Vmitr is confirmed', [`Hello ${visitor.name},`, `We look forward to meeting you at the ${chapter.name} chapter on ${when}.`, `Venue: ${meeting.venue}`, 'Please bring your visiting cards.']);
  return { done: `See you on ${when}, ${meeting.venue}.` };
});
