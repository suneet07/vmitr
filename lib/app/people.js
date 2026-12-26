import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { sql } from './db';
import { Problem } from './forms';
import { loginAdmin } from './supabase';

export const siteUrl = () => (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL}` : 'http://localhost:3000')).replace(/\/$/, '');

export const record = (me, what, chapterId = null, db = sql) => db`insert into activity (member_id, chapter_id, what) values (${me?.id ?? null}, ${chapterId}, ${what})`;

const hash = token => createHash('sha256').update(token).digest('hex');

/* A one-time link for setting a password: a new one replaces any earlier one */
export async function passwordLink(memberId, hours) {
  const token = randomBytes(32).toString('base64url');
  await sql.begin(async db => {
    await db`delete from password_links where member_id = ${memberId} or expires_at < now()`;
    await db`insert into password_links (token_hash, member_id, expires_at) values (${hash(token)}, ${memberId}, now() + make_interval(hours => ${hours}))`;
  });
  return `${siteUrl()}/welcome?key=${token}`;
}

export async function linkOwner(token) {
  const [member] = await sql`
    select m.id, m.name, m.email, m.auth_id, m.consent_at from password_links l join members m on m.id = l.member_id
    where l.token_hash = ${hash(token)} and l.expires_at > now() and m.status = 'active'`;
  return member;
}

/* Creates the login the first time, and changes its password after that */
export async function setPassword(member, password) {
  const admin = loginAdmin();
  /* Anyone can register an address with Supabase directly. Such a login opens nothing here, and must not block or outlive the invitation. */
  if (!member.auth_id) {
    const [stray] = await sql`select id from auth.users where lower(email) = ${member.email}`;
    if (stray) await admin.deleteUser(stray.id);
  }
  const { data, error } = member.auth_id
    ? await admin.updateUserById(member.auth_id, { password })
    : await admin.createUser({ email: member.email, password, email_confirm: true });
  if (error) {
    if (error.code === 'weak_password') throw new Problem('Please choose a stronger password.');
    throw error;
  }
  await sql`update members set auth_id = ${data.user.id}, consent_at = coalesce(consent_at, now()) where id = ${member.id}`;
  await sql`delete from password_links where member_id = ${member.id}`;
  await sql`delete from auth.sessions where user_id = ${data.user.id}`; /* signs out every other device */
}

export async function removeLogin(member) {
  if (!member.auth_id) return;
  const { error } = await loginAdmin().deleteUser(member.auth_id);
  if (error && error.code !== 'user_not_found') throw error;
  await sql`update members set auth_id = null where id = ${member.id}`;
}
