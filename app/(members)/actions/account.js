'use server';

import { redirect } from 'next/navigation';
import { post } from '@/lib/app/api';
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

/* Creates the very first admin. Needs the setup code kept on the backend. */
export const setUp = action(async form => {
  await startSession(await post('/auth/setup', fields(form)));
  redirect('/dashboard/admin');
});
