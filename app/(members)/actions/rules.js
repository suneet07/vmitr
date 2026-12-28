'use server';

import { at, post, put, remove } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

export const saveFee = action(form => post('/admin/fees', fields(form)));
export const removeFee = action(form => remove(at`/admin/fees/${form.get('id')}`));
export const saveSeller = action(form => put('/admin/settings/seller', fields(form)));
export const saveRenewals = action(form => put('/admin/settings/renewals', fields(form)));
export const savePoints = action(form => put('/admin/settings/points', fields(form)));
export const saveAgenda = action(form => put('/admin/settings/agenda', fields(form, 'kind', 'title', 'minutes', 'text')));

export const saveWording = action(form => {
  const path = at`/admin/wording/${form.get('key')}`;
  return form.get('step') === 'reset' ? remove(path) : put(path, fields(form));
});
