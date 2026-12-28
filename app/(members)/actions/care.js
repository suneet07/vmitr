'use server';

/* Looking after chapters: regions, jobs, renewals, chapter money, education and the library */
import { at, post, put, remove } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

const chapter = form => at`/chapters/${form.get('chapter')}`;

export const saveRegion = action(form => {
  if (!form.get('id')) return post('/admin/regions', fields(form));
  const one = at`/admin/regions/${form.get('id')}`;
  return form.get('step') === 'delete' ? remove(one) : put(one, fields(form));
});

export const changeJob = action(form => (form.get('step') === 'remove' ? remove : post)(`${chapter(form)}/team`, fields(form)));

export const answerRenewal = action(form => put(chapter(form) + at`/renewals/${form.get('member')}`, fields(form)));

/* Money */
export const recordHere = action(form => post(chapter(form) + at`/money/payments/${form.get('id')}/record`, fields(form)));
export const renewHere = action(form => post(`${chapter(form)}/money/renewals`, fields(form)));
export const addMoney = action(form => post(`${chapter(form)}/money/entries`, fields(form)));
export const removeMoney = action(form => remove(chapter(form) + at`/money/entries/${form.get('id')}`));

/* Education */
export const saveTopic = action(form => put(chapter(form) + at`/education/topics/${form.get('meeting')}`, fields(form)));
export const assignCourse = action(form => post(`${chapter(form)}/education/assignments`, fields(form, 'members')));
export const unassignCourse = action(form => remove(chapter(form) + at`/education/assignments/${form.get('id')}`));
export const addHours = action(form => post(`${chapter(form)}/education/hours`, fields(form, 'members')));
/* From an admin, to every chapter or one */
export const assignEverywhere = action(form => {
  const { to, ...body } = fields(form);
  return post(at`/admin/courses/${form.get('id')}/assign`, { ...body, chapter: to });
});

/* The library of a chapter, or of all of Vmitr when the form names no chapter */
const library = form => (form.get('chapter') ? `${chapter(form)}/library` : '/admin/library');
export const addPaper = action(async form => {
  const { file, ...values } = fields(form);
  const chosen = file?.size ? { name: file.name, content: Buffer.from(await file.arrayBuffer()).toString('base64') } : null;
  return post(library(form), { ...values, file: chosen });
});
export const removePaper = action(form => remove(library(form) + at`/${form.get('id')}`));
