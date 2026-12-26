import { sql } from '../../config/database.js';

export const isActiveLogin = async login =>
  (await sql`select from members where auth_id = ${login} and status = 'active'`).length > 0;

/* The member who asked for a new password, unless they got a link in the last two minutes */
export const findForReset = async address => (await sql`
  select id, name from members m where email = ${address} and status = 'active'
    and not exists (
      select from password_links l
      where l.member_id = m.id and l.expires_at between now() + interval '58 minutes' and now() + interval '1 hour')`)[0];

export async function replaceLink(memberId, hash, hours, db) {
  await db`delete from password_links where member_id = ${memberId} or expires_at < now()`;
  await db`insert into password_links (token_hash, member_id, expires_at) values (${hash}, ${memberId}, now() + make_interval(hours => ${hours}))`;
}

export const removeLinks = memberId => sql`delete from password_links where member_id = ${memberId}`;

export const findByLink = async hash => (await sql`
  select m.id, m.name, m.email, m.auth_id, m.consent_at
  from password_links l join members m on m.id = l.member_id
  where l.token_hash = ${hash} and l.expires_at > now() and m.status = 'active'`)[0];

/* Supabase keeps its logins and sessions in the schema "auth" */
export const strayLogin = async address => (await sql`select id from auth.users where lower(email) = ${address}`)[0];
export const removeSessions = login => sql`delete from auth.sessions where user_id = ${login}`;

export const saveLogin = (memberId, login) => sql`
  update members set auth_id = ${login}, consent_at = coalesce(consent_at, now()) where id = ${memberId}`;
export const clearLogin = memberId => sql`update members set auth_id = null where id = ${memberId}`;

export const adminExists = async () =>
  (await sql`select from members where is_admin and auth_id is not null limit 1`).length > 0;

/* Locks the table, so two people cannot both become the first admin */
export async function firstAdmin(db) {
  await db`lock table members in share row exclusive mode`;
  return (await db`select id, auth_id, email from members where is_admin limit 1`)[0];
}
export const insertAdmin = async (values, db) =>
  (await db`insert into members ${db({ ...values, is_admin: true })} returning *`)[0];
export const updateAdmin = async (id, values, db) =>
  (await db`update members set ${db(values)} where id = ${id} returning *`)[0];
