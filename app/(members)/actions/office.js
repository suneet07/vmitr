'use server';

import { redirect } from 'next/navigation';
import { at, post, put, remove } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

/* Emails */
export const emailMembers = action(async form => {
  const chosen = form.getAll('files').filter(file => file.size);
  const files = await Promise.all(chosen.map(async file => (
    { name: file.name, content: Buffer.from(await file.arrayBuffer()).toString('base64') }
  )));
  return post('/admin/mailings', { subject: form.get('subject'), body: form.get('body'), to: form.getAll('to'), files });
});
export const dailyNow = action(() => post('/admin/emails/daily'));

/* Events */
export const saveEvent = action(form => (form.get('id') ? put(at`/admin/events/${form.get('id')}`, fields(form)) : post('/admin/events', fields(form))));
export const cancelEvent = action(form => post(at`/admin/events/${form.get('id')}/cancel`));
export const saveCame = action(form => put(at`/admin/events/${form.get('id')}/came`, fields(form, 'came')));

/* Training courses */
export const saveCourse = action(async form => {
  if (form.get('id')) return put(at`/admin/courses/${form.get('id')}`, fields(form));
  const { id } = await post('/admin/courses', fields(form));
  return redirect(`/dashboard/admin/courses/${id}`);
});
export const saveLesson = action(form => {
  const lessons = at`/admin/courses/${form.get('course')}/lessons`;
  if (!form.get('id')) return post(lessons, fields(form));
  const one = lessons + at`/${form.get('id')}`;
  if (form.get('step') === 'delete') return remove(one);
  return form.get('step') === 'up' ? post(`${one}/up`) : put(one, fields(form));
});
