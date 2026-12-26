/* Starts the backend for one test file, on an empty database, and signs in made-up members to talk to it */
import './environment.js';
import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { after } from 'node:test';
import postgres from 'postgres';
import { startLoginServer } from './login-server.js';

/* The tests' own connection, for preparing data and looking at what was saved */
export const sql = postgres(process.env.POSTGRES_URL, {
  max: 2, onnotice: () => {}, types: { date: { to: 1082, from: [1082], serialize: value => value, parse: value => value } },
});
const folder = new URL('../../db/migrations/', import.meta.url);
for (const name of (await readdir(folder)).sort()) await sql.unsafe(await readFile(new URL(name, folder), 'utf8'));
const logins = await startLoginServer(sql);
process.env.SUPABASE_URL = logins.url;

const { default: app } = await import('../../src/app.js');
const { sql: backendSql } = await import('../../src/config/database.js');
const backend = await new Promise(done => { const server = app.listen(0, '127.0.0.1', () => done(server)); });
export const address = `http://127.0.0.1:${backend.address().port}`;

after(async () => {
  for (const server of [backend, logins.server]) { server.closeAllConnections(); server.close(); }
  await Promise.all([sql.end(), backendSql.end()]);
});

/* Someone who talks to the backend: api(token).get('/me') gives { status, body } */
export function api(token) {
  const ask = method => async (path, body) => {
    const reply = await fetch(`${address}/api${path}`, {
      method,
      headers: { ...(token && { authorization: `Bearer ${token}` }), ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await reply.text();
    const isJson = reply.headers.get('content-type')?.includes('json');
    return { status: reply.status, headers: reply.headers, body: isJson ? JSON.parse(text) : text };
  };
  return { get: ask('GET'), post: ask('POST'), put: ask('PUT'), patch: ask('PATCH'), delete: ask('DELETE') };
}

export const guest = api();
export const password = 'a-long-test-password';

let count = 0;
const category = async () => {
  count += 1;
  return (await sql`insert into categories (name) values (${`Trade ${count}`}) returning id`)[0].id;
};

/* A chapter whose meeting day is yesterday unless told otherwise, so there is always a meeting that was already held */
export const addChapter = async (name, values = {}) => (await sql`
  insert into chapters ${sql({
    name, slug: name.toLowerCase(), meeting_day: (await sql`select extract(dow from india_today() - 1)::int as day`)[0].day,
    meeting_time: '08:00', venue: 'Test Hall', ...values,
  })} returning *`)[0];

/* Adds a member and signs them in. Returns their row together with get, post, put, patch and delete. */
export async function addMember(name, { chapter, jobs = [], ...values } = {}) {
  const login = randomUUID();
  const email = `${name.toLowerCase().replaceAll(' ', '.')}@example.com`;
  await sql`insert into auth.users values (${login}, ${email}, ${password})`;
  const [member] = await sql`
    insert into members ${sql({
      name, email, auth_id: login, phone: `+9198${String(count).padStart(8, '0')}`, joined_on: '2024-01-15',
      chapter_id: chapter?.id ?? null, category_id: chapter ? await category() : null, ...values,
    })} returning *`;
  for (const job of jobs) await sql`insert into jobs ${sql({ member_id: member.id, job })}`;
  const session = randomUUID();
  await sql`insert into auth.sessions values (${session}, ${login})`;
  return { ...member, token: logins.tokenFor(session, login), ...api(logins.tokenFor(session, login)) };
}

/* One day in India, counted from today */
export const dayFromNow = async days => (await sql`select (india_today() + ${days}::int)::date as day`)[0].day;
export const addMeeting = async (chapter, days, values = {}) => (await sql`
  insert into meetings ${sql({ chapter_id: chapter.id, held_on: await dayFromNow(days), start_time: '08:00', venue: 'Test Hall', ...values })}
  returning *`)[0];
