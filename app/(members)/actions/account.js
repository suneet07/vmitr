'use server';

import { redirect } from 'next/navigation';
import { post, put } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';
import { endSession, startSession } from '@/lib/app/session';

export const signIn = action(async form => {
  await startSession(await post('/auth/sign-in', fields(form)));
  redirect('/dashboard');
});

export async function signOut() {
  await endSession();
  redirect('/sign-in');
}

export const askForReset = action(form => post('/auth/forgot', fields(form)));

export const choosePassword = action(async form => {
  await startSession(await post('/auth/password', fields(form)));
  redirect('/dashboard');
});

/* Changing it ends every session, this one included, so the new one is kept right away */
export const changePassword = action(async form => {
  const { session, message } = await put('/me/password', fields(form));
  await startSession(session);
  return { message };
});

/* Creates the very first admin. Needs the setup code kept on the backend. */
export const setUp = action(async form => {
  await startSession(await post('/auth/setup', fields(form)));
  redirect('/dashboard/admin');
});
