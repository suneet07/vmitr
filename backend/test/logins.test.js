import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addChapter, addMember, api, guest, password, sql } from './support/api.js';

const chapter = await addChapter('North');
const newPassword = { password: 'another-long-password', again: 'another-long-password' };
const keyOf = link => new URL(link).searchParams.get('key');

const admin = await addMember('Admin', { is_admin: true });
const member = await addMember('Member', { chapter });

test('signing in needs the right password', async () => {
  const wrong = await guest.post('/auth/sign-in', { email: member.email, password: 'not the password' });
  assert.equal(wrong.status, 422);
  assert.equal(wrong.body.access_token, undefined);
  const right = await guest.post('/auth/sign-in', { email: member.email, password });
  assert.equal(right.status, 200);
  const me = await api(right.body.access_token).get('/me');
  assert.equal(me.body.name, 'Member');
  assert.equal(me.body.auth_id, undefined);
});

test('a made-up or missing token opens nothing', async () => {
  assert.equal((await guest.get('/me')).status, 401);
  assert.equal((await api('nonsense').get('/me')).status, 401);
  const [head, , signature] = member.token.split('.');
  const forged = Buffer.from(JSON.stringify({ sub: admin.auth_id, exp: 9999999999 })).toString('base64url');
  assert.equal((await api(`${head}.${forged}.${signature}`).get('/me')).status, 401);
});

test('a login without a membership opens nothing', async () => {
  await sql`insert into auth.users values (gen_random_uuid(), 'stranger@example.com', ${password})`;
  const reply = await guest.post('/auth/sign-in', { email: 'stranger@example.com', password });
  assert.match(reply.body.error, /not active/);
});

test('an invitation works once, needs consent, and signs the member in', async () => {
  const form = {
    name: 'Newcomer', company: 'Newcomer Works', email: 'newcomer@example.com', phone: '9811100001', chapter_id: chapter.id,
    category_id: (await sql`insert into categories (name) values ('Newcomer trade') returning id`)[0].id, joined_on: '2026-01-05',
  };
  assert.equal((await admin.post('/admin/members', form)).status, 201);
  const [{ id }] = await sql`select id from members where email = 'newcomer@example.com'`;
  const first = await admin.post(`/admin/members/${id}/invite`);
  const second = await admin.post(`/admin/members/${id}/invite`);
  assert.equal((await guest.get(`/auth/invitation?key=${keyOf(first.body.share.href)}`)).status, 404, 'a new link replaces the old one');
  const key = keyOf(second.body.share.href);
  assert.deepEqual((await guest.get(`/auth/invitation?key=${key}`)).body, { name: 'Newcomer', email: 'newcomer@example.com', needs_consent: true });
  assert.match((await guest.post('/auth/password', { key, ...newPassword })).body.error, /privacy notice/);
  assert.match((await guest.post('/auth/password', { key, consent: 'yes', password: 'short', again: 'short' })).body.error, /10 to 72/);
  const done = await guest.post('/auth/password', { key, consent: 'yes', ...newPassword });
  assert.equal(done.status, 200);
  assert.equal((await api(done.body.access_token).get('/me')).body.name, 'Newcomer');
  assert.equal((await guest.post('/auth/password', { key, consent: 'yes', ...newPassword })).status, 422, 'the link is used up');
});

test('a login someone registered with a member\'s address does not outlive the invitation', async () => {
  const person = await addMember('Early Bird', { chapter });
  await sql`update members set auth_id = null where id = ${person.id}`;
  const { body } = await admin.post(`/admin/members/${person.id}/invite`);
  assert.equal((await guest.post('/auth/password', { key: keyOf(body.share.href), consent: 'yes', ...newPassword })).status, 200);
  assert.equal((await sql`select from auth.users where id = ${person.auth_id}`).length, 0);
  assert.equal((await guest.post('/auth/sign-in', { email: person.email, ...newPassword })).status, 200);
});

test('an expired link does not work, and links are only kept as a hash', async () => {
  const { body } = await admin.post(`/admin/members/${member.id}/invite`);
  const key = keyOf(body.share.href);
  const [link] = await sql`select token_hash from password_links where member_id = ${member.id}`;
  assert.notEqual(link.token_hash, key);
  await sql`update password_links set expires_at = now() - interval '1 minute' where member_id = ${member.id}`;
  assert.equal((await guest.post('/auth/password', { key, consent: 'yes', ...newPassword })).status, 422);
});

test('a new password signs out the other devices', async () => {
  const person = await addMember('Phone Loser', { chapter });
  const { body } = await admin.post(`/admin/members/${person.id}/invite`);
  await guest.post('/auth/password', { key: keyOf(body.share.href), consent: 'yes', ...newPassword });
  assert.equal((await person.get('/me')).status, 401);
});

test('a suspended member loses access at once, and gets it back', async () => {
  const person = await addMember('Suspended', { chapter });
  assert.equal((await person.get('/me')).status, 200);
  await admin.put(`/admin/members/${person.id}/status`, { status: 'suspended' });
  assert.equal((await person.get('/me')).status, 401);
  assert.match((await guest.post('/auth/sign-in', { email: person.email, password })).body.error, /not active/);
  await admin.put(`/admin/members/${person.id}/status`, { status: 'active' });
  assert.equal((await person.get('/me')).status, 200);
});

test('a removed member loses their login and their jobs', async () => {
  const person = await addMember('Leaver', { chapter, jobs: ['head'] });
  assert.equal((await admin.put(`/admin/members/${person.id}/status`, { status: 'left' })).status, 200);
  assert.equal((await sql`select from auth.users where id = ${person.auth_id}`).length, 0);
  assert.equal((await sql`select from jobs where member_id = ${person.id}`).length, 0);
  assert.equal((await person.get('/me')).status, 401);
});

test('forgetting a password gives nothing away', async () => {
  const known = await guest.post('/auth/forgot', { email: member.email });
  const unknown = await guest.post('/auth/forgot', { email: 'nobody@example.com' });
  assert.deepEqual(known.body, unknown.body);
});

test('five wrong passwords close an address for a while, and a new password opens it again', async () => {
  const guarded = await addMember('Guarded', { chapter });
  const enter = word => guest.post('/auth/sign-in', { email: guarded.email, password: word });
  for (let count = 0; count < 5; count += 1) assert.match((await enter('wrong password')).body.error, /not right/);
  assert.match((await enter(password)).body.error, /15 minutes/);
  assert.equal((await guest.post('/auth/sign-in', { email: member.email, password: 'wrong password' })).status, 422);
  const { share } = (await admin.post(`/admin/members/${guarded.id}/invite`)).body;
  assert.equal((await guest.post('/auth/password', { key: keyOf(share.href), consent: 'yes', ...newPassword })).status, 200);
  assert.equal((await enter(newPassword.password)).status, 200);
});

test('anyone signed in can change their own password, with the current one', async () => {
  for (const values of [{ chapter }, { chapter, jobs: ['head'] }, { is_admin: true }]) {
    const person = await addMember(`Changer ${Object.keys(values).join(' ')}`, values);
    const change = body => person.put('/me/password', { current: password, ...newPassword, ...body });
    assert.match((await change({ current: 'wrong password' })).body.error, /current password is not right/);
    assert.match((await change({ again: 'something else entirely' })).body.error, /not the same/);
    assert.match((await change({ password: 'short', again: 'short' })).body.error, /10 to 72/);
    assert.match((await change({ password, again: password })).body.error, /different/);
    assert.equal((await person.get('/me')).status, 200, 'a refused change ends no session');
    const done = await change();
    assert.equal(done.status, 200);
    assert.equal((await api(done.body.session.access_token).get('/me')).body.name, person.name);
    assert.equal((await person.get('/me')).status, 401, 'other sessions end');
    assert.equal((await guest.post('/auth/sign-in', { email: person.email, password })).status, 422);
    assert.equal((await guest.post('/auth/sign-in', { email: person.email, ...newPassword })).status, 200);
  }
  assert.equal((await guest.put('/me/password', { current: password, ...newPassword })).status, 401);
});

test('guessing the current password is stopped after five tries', async () => {
  const person = await addMember('Left Open', { chapter });
  const guess = current => person.put('/me/password', { current, ...newPassword });
  for (let count = 0; count < 5; count += 1) assert.match((await guess(`wrong guess ${count}`)).body.error, /not right/);
  assert.match((await guess(password)).body.error, /15 minutes/);
});
