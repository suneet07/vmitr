'use server';

import { redirect } from 'next/navigation';
import { at, patch, post, postFile, put, putFile, remove } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

/* Adds a new entry, or changes the one whose id is in the form */
const save = (path, form) => (form.get('id') ? put(`${path}/${encodeURIComponent(form.get('id'))}`, fields(form)) : post(path, fields(form)));

export const saveReferral = action(async form => {
  await save('/referrals', form);
  redirect('/dashboard/referrals?view=given&done=referral');
});

/* A won referral goes straight on to thanking its giver */
export const moveReferral = action(async form => {
  const answer = await patch(at`/referrals/${form.get('id')}/status`, fields(form));
  if (form.get('status') === 'won') redirect(at`/dashboard/add/business?referral=${form.get('id')}`);
  return answer;
});

export const saveBusiness = action(async form => {
  await save('/business', form);
  redirect('/dashboard/business?done=business');
});

export const saveOneToOne = action(async form => {
  await save('/one-to-ones', form);
  redirect('/dashboard/one-to-ones?done=one-to-one');
});

const entries = {
  referral: ['/referrals', '/dashboard/referrals?view=given&done=deleted'],
  business: ['/business', '/dashboard/business?done=deleted'],
  'one-to-one': ['/one-to-ones', '/dashboard/one-to-ones?done=deleted'],
};
export const deleteEntry = action(async form => {
  const [path, next] = entries[form.get('kind')];
  await remove(`${path}/${encodeURIComponent(form.get('id'))}`);
  redirect(next);
});

export const saveProfile = action(form => put('/me', fields(form)));
export const requestChange = action(form => post('/me/change-requests', fields(form)));

/* Called by the picture button itself, with the picture the browser made small */
const savePhoto = action(form => (
  form.get('which') === 'gallery' ? postFile('/me/gallery', form.get('picture')) : putFile(at`/me/pictures/${form.get('which')}`, form.get('picture'))
));
export const removePicture = action(form => remove(at`/me/gallery/${form.get('id')}`));
export async function savePicture(which, picture) {
  if (!(picture instanceof Blob) || picture.size > 400_000) return { error: 'That picture could not be used. Please try a JPG or PNG.' };
  const form = new FormData();
  form.set('which', which);
  form.set('picture', picture);
  const { error } = await savePhoto({}, form);
  return { error };
}

export const inviteVisitor = action(form => post('/visitors', fields(form)));

export const nameSubstitute = action(form => {
  const path = at`/meetings/${form.get('meeting')}/substitute`;
  return form.get('remove') ? remove(path) : put(path, fields(form));
});
