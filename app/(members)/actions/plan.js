'use server';

import { at, post, put, remove } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

const chapter = form => at`/chapters/${form.get('chapter')}`;

export const saveGoal = action(form => post(`${chapter(form)}/goals`, fields(form)));
export const removeGoal = action(form => remove(chapter(form) + at`/goals/${form.get('id')}`));

export const saveSpeaker = action(form => put(chapter(form) + at`/speakers/${form.get('meeting')}`, fields(form)));

export const startMentoring = action(form => post(`${chapter(form)}/mentoring`, fields(form)));
export const stopMentoring = action(form => remove(chapter(form) + at`/mentoring/${form.get('id')}`));

export const saveAbout = action(form => put(`${chapter(form)}/about`, fields(form)));

/* News for one chapter, or for all of Vmitr when the form names no chapter */
export const saveNews = action(form => {
  const path = form.get('chapter') ? `${chapter(form)}/news` : '/admin/news';
  if (!form.get('id')) return post(path, fields(form));
  const one = path + at`/${form.get('id')}`;
  return form.get('step') === 'delete' ? remove(one) : put(one, fields(form));
});

export const saveReview = action(form => put(`${chapter(form)}/reviews`, fields(form)));
export const emailSummary = action(form => post(chapter(form) + at`/meetings/${form.get('meeting')}/summary`));
