import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { at, connected, homeOf, load } from './api';
import { accessToken } from './session';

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

/* What the person may do in one chapter: { role, jobs, above, view_only }. Used only to leave out what would be refused. */
export const accessTo = async slug => (await load(at`/chapters/${slug}`)).access;

/* A member who belongs to a chapter. People without one go to the screens for those who look after chapters. */
export async function requireChapterMember() {
  const me = await requireMember();
  return me.chapter_id ? me : redirect(homeOf(me));
}

export async function requireAdmin() {
  const me = await requireMember();
  return me.is_admin ? me : notFound();
}
