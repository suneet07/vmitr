import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { accessToken } from './session';

/* All of the website's data comes from the Express backend in backend/, through this file */
const base = process.env.API_URL?.replace(/\/$/, '');

/* Without a backend the member area is closed, and the public website works as before */
export const connected = Boolean(base && process.env.NEXT_PUBLIC_SUPABASE_URL);

/* A mistake the person can fix; its text is shown on the form */
export class Problem extends Error {}

/* Builds an address and makes every value in it safe: at`/groups/${id}/posts` */
export const at = (parts, ...values) => String.raw({ raw: parts }, ...values.map(value => encodeURIComponent(value ?? '')));

/* These answer the same for everyone, so they are asked without the person's token */
const open = /^\/(public|cards|auth)\//;

async function request(method, path, { body, headers } = {}) {
  const token = open.test(path) ? null : await accessToken();
  return fetch(`${base}/api${path}`, {
    method, body, headers: { ...headers, ...(token && { Authorization: `Bearer ${token}` }) }, cache: 'no-store', redirect: 'manual',
  });
}

/* Reads the answer. Anything unexpected becomes an error, which shows the error page or the form's general message. */
async function read(reply) {
  if (reply.status === 204) return {};
  const answer = await reply.json().catch(() => ({}));
  if (reply.ok) return answer;
  if (answer.code === 'signed_out') redirect('/sign-in');
  if (reply.status < 500 && answer.error) throw Object.assign(new Problem(answer.error), { status: reply.status, code: answer.code });
  throw new Error(`The backend answered ${reply.status} to ${reply.url}`);
}

const fetchOnce = cache(async address => read(await request('GET', address)));

const withQuery = (path, query) => {
  const words = new URLSearchParams(Object.entries(query).filter(([, value]) => typeof value === 'string')).toString();
  return words ? `${path}?${words}` : path;
};

/* Where someone without a chapter belongs: Vmitr staff, or people who look after chapters */
export const homeOf = me => (me.is_admin ? '/dashboard/admin' : '/dashboard/region');

/* What a page shows. A page the person may not see looks the same as one that does not exist. */
export async function load(path, query = {}) {
  if (!connected) notFound();
  try {
    return await fetchOnce(withQuery(path, query));
  } catch (error) {
    if (error.code === 'no_chapter') redirect(homeOf(await fetchOnce('/me')));
    if (error instanceof Problem) notFound();
    throw error;
  }
}

/* The same for something that may be missing: gives null instead of the "not found" page */
export async function find(path, query = {}) {
  if (!connected) return null;
  try {
    return await fetchOnce(withQuery(path, query));
  } catch (error) {
    if (error instanceof Problem) return null;
    throw error;
  }
}

/* For actions: sends a change to the backend */
const send = method => async (path, body = {}) => {
  if (!connected) throw new Problem('The member area is not set up yet.');
  return read(await request(method, path, { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }));
};
export const post = send('POST');
export const put = send('PUT');
export const patch = send('PATCH');
export const remove = send('DELETE');

const sendFile = method => async (path, file) => read(await request(method, path, { body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } }));
export const putFile = sendFile('PUT');
export const postFile = sendFile('POST');

const passed = ['content-type', 'content-disposition', 'cache-control', 'etag', 'x-content-type-options', 'content-security-policy'];

/* Hands on a file (a picture, an Excel sheet, a contact card) from the backend as it is */
export async function forward(path, headers = {}) {
  if (!connected) return new Response(null, { status: 404 });
  const reply = await request('GET', path, { headers });
  if (reply.status === 401) redirect('/sign-in');
  if (reply.status >= 400) return new Response(null, { status: 404 });
  const kept = passed.filter(name => reply.headers.has(name)).map(name => [name, reply.headers.get(name)]);
  return new Response(reply.status === 304 ? null : reply.body, { status: reply.status, headers: kept });
}

/* Hands a request from another service (the daily timer, Razorpay) to the backend, with its own proof of who it is */
export async function relay(request, path, names) {
  if (!connected) return new Response(null, { status: 404 });
  const headers = Object.fromEntries(names.filter(name => request.headers.has(name)).map(name => [name, request.headers.get(name)]));
  const reply = await fetch(`${base}/api${path}`, {
    method: request.method, headers, body: request.method === 'POST' ? await request.arrayBuffer() : undefined, cache: 'no-store',
  });
  return new Response(await reply.text(), { status: reply.status, headers: { 'Content-Type': reply.headers.get('content-type') ?? 'text/plain' } });
}
