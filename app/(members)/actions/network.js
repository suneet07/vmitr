'use server';

import { redirect } from 'next/navigation';
import { at, patch, post, put, remove } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

/* Testimonials */
export const askTestimonial = action(form => post('/testimonials/requests', fields(form)));
export const writeTestimonial = action(form => post('/testimonials', fields(form)));
export const showTestimonial = action(form => patch(at`/testimonials/${form.get('id')}`, fields(form)));
export const removeTestimonial = action(form => remove(at`/testimonials/${form.get('id')}`));

/* Connections with members of other chapters */
export const connect = action(form => post(at`/connections/${form.get('member')}`));
export const answerConnection = action(form => {
  const path = at`/connections/${form.get('member')}`;
  return form.get('answer') === 'yes' ? post(`${path}/accept`) : remove(path);
});

/* Learning and training */
export const saveLearning = action(form => post('/learning', fields(form)));
export const removeLearning = action(form => remove(at`/learning/${form.get('id')}`));
export const finishLesson = action(form => {
  const path = at`/courses/lessons/${form.get('lesson')}/done`;
  return form.get('undo') ? remove(path) : put(path);
});

/* Events */
export const bookEvent = action(form => post(at`/events/${form.get('event')}/booking`));
export const cancelBooking = action(form => remove(at`/events/${form.get('event')}/booking`));

/* The member's own small things */
export const saveCard = action(form => put('/me/card', fields(form)));
export const giveFeedback = action(form => post('/feedback', fields(form)));
export const answerSpeaking = action(form => put(at`/speakers/${form.get('meeting')}`, fields(form)));
export const tickMentoring = action(form => put(at`/mentoring/${form.get('id')}`, fields(form, 'week')));
export const askHelper = action(form => post('/helper/questions', fields(form)));

/* Groups */
export const saveGroup = action(async form => {
  const id = form.get('id');
  const saved = await (id ? put(at`/groups/${id}`, fields(form)) : post('/groups', fields(form)));
  redirect(`/dashboard/groups/${saved.id}`);
});
export const joinGroup = action(form => post(at`/groups/${form.get('id')}/${form.get('step') === 'leave' ? 'leave' : 'join'}`));
export const manageGroup = action(async form => {
  const group = at`/groups/${form.get('id')}`;
  if (form.get('step') === 'delete') {
    await remove(group);
    redirect('/dashboard/groups');
  }
  const person = group + at`/people/${form.get('member')}`;
  return form.get('step') === 'remove' ? remove(person) : post(`${person}/${form.get('step') === 'accept' ? 'accept' : 'invite'}`);
});
export const writePost = action(form => post(at`/groups/${form.get('id')}/posts`, fields(form)));
export const removePost = action(form => remove(at`/groups/posts/${form.get('id')}`));

export const sendMessage = action(form => post(at`/messages/${form.get('to')}`, fields(form)));
