'use server';

import { redirect } from 'next/navigation';
import { at, post, remove } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

/* The public application form. The code is the key to the applicant's own page. */
export const apply = action(async form => {
  const { code, ...answer } = await post(at`/public/chapters/${form.get('chapter')}/applications`, fields(form));
  if (code) redirect(at`/application/${code}?new=1`);
  return answer;
});

export const withdraw = action(form => post(at`/public/applications/${form.get('code')}/withdraw`), '/application');

const step = name => action(form => post(at`/chapters/${form.get('chapter')}/applications/${form.get('id')}/` + name, fields(form)));

/* The chapter recommends or declines. Vmitr approves. */
export const review = step('review');
export const approve = step('approve');

export const eraseApplication = action(async form => {
  await remove(at`/admin/applications/${form.get('id')}`);
  redirect('/dashboard/admin/applications?done=deleted_application');
});
