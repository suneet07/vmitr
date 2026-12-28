'use server';

import { at, patch, post, Problem, put } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

const meeting = form => at`/chapters/${form.get('chapter')}/meetings/${form.get('meeting')}`;

/* The attendance form has one field "mark-<member>" for each member, and "substitute-<member>" where someone sent a substitute */
const attendanceIn = form => [...form.keys()].filter(name => name.startsWith('mark-')).map(name => {
  const member = name.slice('mark-'.length);
  return { member_id: member, mark: form.get(name), substitute_name: form.get(`substitute-${member}`) ?? '' };
});

export const saveMeeting = action(form => {
  const body = { notes: form.get('notes'), attendance: attendanceIn(form) };
  switch (form.get('step')) {
    case 'draft': return put(`${meeting(form)}/draft`, body);
    case 'submit': return post(`${meeting(form)}/submit`, body);
    case 'holiday': return post(`${meeting(form)}/holiday`, body);
    default: throw new Problem('Please choose what to do.');
  }
});
export const reopenMeeting = action(form => post(`${meeting(form)}/reopen`));

export const moveVisitor = action(form => patch(at`/chapters/${form.get('chapter')}/visitors/${form.get('id')}/status`, fields(form)));
export const addVisitor = action(form => post(at`/chapters/${form.get('chapter')}/visitors`, fields(form)));
