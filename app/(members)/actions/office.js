'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { requireAdmin } from '@/lib/app/auth';
import { runDaily } from '@/lib/app/daily';
import { sql } from '@/lib/app/db';
import { action, choice, date, id, isId, link, Problem, text, whole } from '@/lib/app/forms';
import { day, jobNames, plural } from '@/lib/app/format';
import { deliver, mailReady } from '@/lib/app/mail';
import { record } from '@/lib/app/people';
import { fill } from '@/lib/app/wording';

const refresh = () => revalidatePath('/dashboard', 'layout');

/* An email from an admin to the people they ticked */
export const emailMembers = action(async form => {
  const me = await requireAdmin();
  const subject = text(form, 'subject', 'the subject');
  const body = text(form, 'body', 'the message', { max: 8000 });
  const ids = [...new Set(form.getAll('to').map(String))].filter(isId);
  const people = ids.length ? await sql`select id, name, email from members where id in ${sql(ids)} and email is not null and status <> 'left' order by name` : [];
  if (!people.length) throw new Problem('Please tick at least one person.');
  const files = form.getAll('files').filter(file => file.size);
  if (files.length > 5 || files.reduce((sum, file) => sum + file.size, 0) > 3e6) throw new Problem('Please attach up to 5 files, 3 MB in all.');
  const attachments = await Promise.all(files.map(async file => ({ filename: file.name.slice(0, 120), content: Buffer.from(await file.arrayBuffer()).toString('base64') })));
  const [mailing] = await sql`insert into mailings ${sql({ member_id: me.id, subject, body, audience: `${plural(people.length, 'person', 'people')}${files.length ? `, ${plural(files.length, 'file')} attached` : ''}` })} returning id`;
  await record(me, `Emailed ${plural(people.length, 'person', 'people')}: ${subject}`);
  /* A long list is sent after the page has answered */
  after(async () => {
    for (const person of people) await deliver({ kind: 'mailing', to: person.email, subject: fill(subject, { name: person.name }), body: fill(body, { name: person.name }), mailing: mailing.id, attachments: attachments.length ? attachments : undefined });
  });
  return { done: mailReady ? `On its way to ${plural(people.length, 'person', 'people')}. The email log shows each one.` : `Written for ${plural(people.length, 'person', 'people')}. No sending service is set up yet, so nothing left Vmitr; you can read them in the email log.` };
});

export const dailyNow = action(async () => {
  const me = await requireAdmin();
  const count = await runDaily();
  await record(me, 'Ran the daily reminders by hand');
  refresh();
  return { done: count ? `Wrote ${plural(count, 'email')}.` : 'Nothing was due.' };
});

/* Events */
export const saveEvent = action(async form => {
  const me = await requireAdmin();
  const eventId = id(form, 'id', 'the event', { optional: true });
  const start = String(form.get('start_time') ?? '');
  if (!/^([01]\d|2[0-3]):[0-5]\d/.test(start)) throw new Problem('Please choose the start time.');
  const seats = String(form.get('seats') ?? '').trim();
  const values = {
    title: text(form, 'title', 'the title', { max: 120 }), about: text(form, 'about', 'the description', { max: 3000, optional: true }), place: text(form, 'place', 'the place', { max: 300 }), chapter_id: id(form, 'chapter', 'a chapter', { optional: true }),
    held_on: date(form, 'held_on', 'the event'), start_time: start, seats: seats ? whole(form, 'seats', 'the number of places', 1, 10000) : null, price: whole(form, 'price', 'the price', 0, 1e6), learning_hours: whole(form, 'learning_hours', 'the learning hours', 0, 10),
  };
  if (eventId) await sql`update events set ${sql(values)} where id = ${eventId}`;
  else await sql`insert into events ${sql(values)}`;
  await record(me, `${eventId ? 'Changed' : 'Added'} the event ${values.title}, ${day(values.held_on)}`, values.chapter_id);
  refresh();
  return { done: eventId ? 'Saved. People who already booked keep their price.' : 'Added. Members can book now.' };
});

export const cancelEvent = action(async form => {
  const me = await requireAdmin();
  const eventId = id(form, 'id', 'the event');
  const paid = await sql.begin(async db => {
    const [event] = await db`update events set cancelled = true where id = ${eventId} and not cancelled returning title, chapter_id`;
    if (!event) throw new Problem('This event is already cancelled.');
    await db`update payments set status = 'cancelled' where status = 'due' and booking_id in (select id from bookings where event_id = ${eventId})`;
    await record(me, `Cancelled the event ${event.title}`, event.chapter_id, db);
    return (await db`select from payments where status = 'paid' and booking_id in (select id from bookings where event_id = ${eventId})`).length;
  });
  refresh();
  return { done: paid ? `Cancelled. ${plural(paid, 'person has', 'people have')} already paid, so please pay them back.` : 'Cancelled.' };
});

/* Who came. Their learning hours are added, or taken back when the tick is removed. */
export const saveCame = action(async form => {
  await requireAdmin();
  const eventId = id(form, 'id', 'the event');
  const came = form.getAll('came').map(String).filter(isId);
  await sql.begin(async db => {
    const [event] = await db`select * from events where id = ${eventId} and held_on <= india_today() for update`;
    if (!event) throw new Problem('You can tick who came from the day of the event.');
    await db`update bookings set came = (id = any(${came}::uuid[])) where event_id = ${eventId}`;
    await db`delete from learning l where l.meeting_id is null and l.source in (select 'event:' || event_id || ':' || member_id from bookings where event_id = ${eventId} and not came)`;
    if (event.learning_hours) await db`
      insert into learning (chapter_id, member_id, kind, title, hours, learned_on, source)
      select m.chapter_id, m.id, 'event', ${event.title}, ${event.learning_hours}, ${event.held_on}, 'event:' || b.event_id || ':' || m.id
      from bookings b join members m on m.id = b.member_id where b.event_id = ${eventId} and b.came and m.chapter_id is not null on conflict do nothing`;
  });
  refresh();
  return { done: 'Saved.' };
});

/* Training */
export const saveCourse = action(async form => {
  const me = await requireAdmin();
  const courseId = id(form, 'id', 'the course', { optional: true });
  const job = String(form.get('job') ?? '');
  if (job && !(job in jobNames)) throw new Problem('Please choose a job from the list.');
  const values = { title: text(form, 'title', 'the title', { max: 120 }), about: text(form, 'about', 'the description', { max: 500, optional: true }), job: job || null, hours: whole(form, 'hours', 'the learning hours', 1, 10), active: !courseId || form.get('active') === 'yes' };
  const [saved] = courseId ? await sql`update courses set ${sql(values)} where id = ${courseId} returning id` : await sql`insert into courses ${sql(values)} returning id`;
  if (!saved) throw new Problem('That course was not found.');
  await record(me, `${courseId ? 'Changed' : 'Added'} the course ${values.title}`);
  if (!courseId) redirect(`/dashboard/admin/courses/${saved.id}`);
  refresh();
  return { done: 'Saved.' };
});

export const saveLesson = action(async form => {
  await requireAdmin();
  const course = id(form, 'course', 'the course');
  const lesson = id(form, 'id', 'the lesson', { optional: true });
  const step = String(form.get('step') ?? '');
  if (step === 'delete') {
    await sql`delete from lessons where id = ${lesson} and course_id = ${course}`;
  } else if (step === 'up') {
    await sql.begin(async db => {
      const [here] = await db`select * from lessons where id = ${lesson} and course_id = ${course}`;
      const [above] = here ? await db`select * from lessons where course_id = ${course} and position < ${here.position} order by position desc limit 1` : [];
      if (!above) return;
      await db`update lessons set position = ${above.position} where id = ${here.id}`;
      await db`update lessons set position = ${here.position} where id = ${above.id}`;
    });
  } else {
    const values = { title: text(form, 'title', 'the title', { max: 150 }), body: text(form, 'body', 'the text', { max: 20000, optional: true }), video: link(form, 'video', 'the video link') };
    if (!values.body && !values.video) throw new Problem('Please add some text or a video link.');
    if (lesson) await sql`update lessons set ${sql(values)} where id = ${lesson} and course_id = ${course}`;
    else await sql`insert into lessons (course_id, position, title, body, video) select ${course}::uuid, coalesce(max(position), 0) + 1, ${values.title}, ${values.body}, ${values.video} from lessons where course_id = ${course}`;
  }
  refresh();
  return { done: 'Saved.' };
});
