'use server';

import { revalidatePath } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { at, post, Problem, put } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

/* Members. Each job on the form is a tick box called "job-<name>". */
export const saveMember = action(async form => {
  const id = form.get('id');
  const jobs = [...form.keys()].filter(name => name.startsWith('job-')).map(name => name.slice('job-'.length));
  const body = { ...fields(form, 'regions', 'advises'), jobs };
  const saved = await (id ? put(at`/admin/members/${id}`, body) : post('/admin/members', body));
  redirect(`/dashboard/admin/members/${saved.id}?done=${id ? 'saved' : 'member'}`);
});
export const invite = action(form => post(at`/admin/members/${form.get('id')}/invite`));
export const setStatus = action(form => put(at`/admin/members/${form.get('id')}/status`, fields(form)));
export const erase = action(async form => {
  await post(at`/admin/members/${form.get('id')}/erase`, fields(form));
  redirect('/dashboard/admin/members?done=erased');
});
export const answerRequest = action(form => post(at`/admin/change-requests/${form.get('id')}/answer`, fields(form)));

/* Called by the import page itself, first to check a list and then to save it */
export async function importMembers(chapter, rows, save) {
  try {
    const answer = await post('/admin/members/import', { chapter, rows, save });
    if (answer.saved) revalidatePath('/dashboard', 'layout');
    return answer;
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Problem) return { error: error.message };
    throw error;
  }
}

export const saveChapter = action(async form => {
  await (form.get('id') ? put(at`/admin/chapters/${form.get('id')}`, fields(form)) : post('/admin/chapters', fields(form)));
  redirect('/dashboard/admin/chapters?done=chapter');
});
export const saveCategory = action(form => (
  form.get('id') ? put(at`/admin/categories/${form.get('id')}`, fields(form)) : post('/admin/categories', fields(form))
));
