import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { connected, sql } from './db';
import { session } from './supabase';

/* The signed-in member, looked up again on every request, so a suspended or removed member loses access at once */
export const currentMember = cache(async () => {
  if (!connected) return null;
  const { data } = await (await session()).auth.getClaims();
  const login = data?.claims?.sub;
  if (!login) return null;
  const [me] = await sql`
    select m.*, c.name as chapter, c.slug as chapter_slug, k.name as category,
      array(select job from jobs where member_id = m.id) as jobs
    from members m left join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
    where m.auth_id = ${login} and m.status = 'active'`;
  return me ?? null;
});

export async function requireMember() {
  return (await currentMember()) ?? redirect('/sign-in');
}

/* A member who belongs to a chapter. Vmitr staff without a chapter go to the admin screens instead. */
export async function requireChapterMember() {
  const me = await requireMember();
  return me.chapter_id ? me : redirect('/dashboard/admin');
}

export async function requireAdmin() {
  const me = await requireMember();
  return me.is_admin ? me : notFound();
}

/* `any` lets every leader of the chapter in; the head and Vmitr admins can do every job */
export const holds = (me, job) => me.is_admin || me.jobs.includes('head') || (job === 'any' ? me.jobs.length > 0 : me.jobs.includes(job));

/* Opens a chapter for someone who leads it, or for a Vmitr admin. Everyone else gets "page not found". */
export async function requireLeader(slug, job = 'any') {
  const me = await requireMember();
  const [chapter] = await sql`select * from chapters where slug = ${slug}`;
  if (!chapter || !(me.is_admin || (me.chapter_id === chapter.id && holds(me, job)))) notFound();
  return { me, chapter };
}
