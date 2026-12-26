'use server';

import { timingSafeEqual } from 'node:crypto';
import { redirect } from 'next/navigation';
import { connected, sql } from '@/lib/app/db';
import { action, email, Problem, text } from '@/lib/app/forms';
import { mailReady, send } from '@/lib/app/mail';
import { linkOwner, passwordLink, record, setPassword } from '@/lib/app/people';
import { session } from '@/lib/app/supabase';

const password = form => {
  const value = String(form.get('password') ?? '');
  if (value.length < 10 || value.length > 72) throw new Problem('Please choose a password of 10 to 72 characters.');
  if (value !== form.get('again')) throw new Problem('The two passwords are not the same.');
  return value;
};

export const signIn = action(async form => {
  const client = await session();
  const { data, error } = await client.auth.signInWithPassword({ email: email(form, 'email'), password: String(form.get('password') ?? '') });
  if (error?.status === 429) throw new Problem('Too many tries. Please wait a few minutes.');
  if (error?.code === 'invalid_credentials') throw new Problem('The email address or password is not right.');
  if (error) throw error;
  if (!(await sql`select from members where auth_id = ${data.user.id} and status = 'active'`).length) {
    await client.auth.signOut({ scope: 'local' });
    throw new Problem('Your membership is not active. Please contact Vmitr.');
  }
  redirect('/dashboard');
});

export async function signOut() {
  await (await session()).auth.signOut({ scope: 'local' });
  redirect('/sign-in');
}

/* The answer is the same whether or not the address belongs to a member */
export const askForReset = action(async form => {
  const address = email(form, 'email');
  if (!mailReady) return { done: 'Please ask your chapter leader or Vmitr for a new sign-in link.' };
  const [member] = await sql`
    select id, name from members m where email = ${address} and status = 'active'
      and not exists (select from password_links l where l.member_id = m.id and l.expires_at between now() + interval '58 minutes' and now() + interval '1 hour')`;
  if (member) {
    await send(address, 'Set a new Vmitr password', [`Hello ${member.name},`, 'Use this link within one hour to set a new password. If you did not ask for it, you can ignore this email.'], { label: 'Set a new password', href: await passwordLink(member.id, 1) });
  }
  return { done: 'If that address belongs to a member, a link is on its way. It works for one hour.' };
});

export const choosePassword = action(async form => {
  const member = await linkOwner(String(form.get('key') ?? ''));
  if (!member) throw new Problem('This link has expired or was already used. Please ask for a new one.');
  if (!member.consent_at && form.get('consent') !== 'yes') throw new Problem('Please read and accept the privacy notice.');
  const chosen = password(form);
  await setPassword(member, chosen);
  await (await session()).auth.signInWithPassword({ email: member.email, password: chosen });
  redirect('/dashboard');
});

/* Creates the very first admin. Needs the SETUP_CODE set on the server, and stops working once an admin exists. */
export const setUp = action(async form => {
  const code = Buffer.from(process.env.SETUP_CODE ?? '');
  const given = Buffer.from(String(form.get('code') ?? ''));
  if (!connected || code.length < 12 || given.length !== code.length || !timingSafeEqual(code, given)) throw new Problem('The setup code is not right.');
  const name = text(form, 'name', 'your name');
  const address = email(form, 'email');
  const chosen = password(form);
  const member = await sql.begin(async db => {
    await db`lock table members in share row exclusive mode`;
    const [admin] = await db`select id, auth_id, email from members where is_admin limit 1`;
    if (admin?.auth_id) throw new Problem('Vmitr is already set up. Please sign in instead.');
    if (admin) return (await db`update members set name = ${name}, email = ${address} where id = ${admin.id} returning *`)[0];
    return (await db`insert into members (name, email, is_admin) values (${name}, ${address}, true) returning *`)[0];
  });
  await setPassword(member, chosen);
  await record(member, `Set up Vmitr and became the first admin`);
  await (await session()).auth.signInWithPassword({ email: address, password: chosen });
  redirect('/dashboard/admin');
});
