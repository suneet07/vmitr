import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { connected, load } from './api';
import { accessToken } from './session';

export { holds } from '../../shared/roles';

/* The signed-in member. The backend looks them up again on every request, and decides what they may see and do;
   these helpers only send people to the right page. */
export const requireMember = () => load('/me');

export const currentMember = cache(async () => {
  if (!connected || !(await accessToken())) return null;
  try {
    return await requireMember();
  } catch {
    return null; /* the token is too old, or the member is suspended */
  }
});

/* A member who belongs to a chapter. Vmitr staff without a chapter go to the admin screens instead. */
export async function requireChapterMember() {
  const me = await requireMember();
  return me.chapter_id ? me : redirect('/dashboard/admin');
}

export async function requireAdmin() {
  const me = await requireMember();
  return me.is_admin ? me : notFound();
}
