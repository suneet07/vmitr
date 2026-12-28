import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addChapter, addMember, address, dayFromNow, guest, sql } from './support/api.js';

const north = await addChapter('North');
const admin = await addMember('Admin', { is_admin: true });
const member = await addMember('Member', { chapter: north, renews_on: await dayFromNow(7) });
const [baker] = await sql`insert into categories (name) values ('Baker') returning id`;
const person = {
  name: 'New Person', email: 'new.person@example.com', phone: '9811100011', chapter_id: north.id, category_id: baker.id, joined_on: '2026-02-01',
};

test('a chapter has one member in each category, unless an admin makes an exception', async () => {
  assert.equal((await admin.post('/admin/members', person)).status, 201);
  assert.match((await admin.post('/admin/members', person)).body.error, /already/);
  const second = { ...person, name: 'Second Baker', email: 'second@example.com' };
  assert.match((await admin.post('/admin/members', second)).body.error, /already has a member in that category/);
  assert.equal((await admin.post('/admin/members', { ...second, category_exception: 'yes' })).status, 201);
});

test('an admin gives a member jobs, and the change is written down', async () => {
  const values = { ...person, name: member.name, email: member.email, category_id: member.category_id, jobs: ['meetings', 'nonsense'] };
  assert.equal((await member.get('/chapters/north/reports')).status, 403);
  assert.equal((await admin.put(`/admin/members/${member.id}`, values)).status, 200);
  assert.equal((await member.get('/chapters/north/reports')).status, 200);
  assert.deepEqual((await member.get('/me')).body.jobs, ['meetings']);
  assert.match(JSON.stringify((await admin.get('/admin/activity')).body), /Edited Member/);
});

test('the last admin cannot be removed', async () => {
  const values = { ...person, name: 'Admin', email: admin.email, category_id: member.category_id, category_exception: 'yes' };
  assert.match((await admin.put(`/admin/members/${admin.id}`, values)).body.error, /at least one admin/);
  assert.equal((await admin.put(`/admin/members/${admin.id}/status`, { status: 'left' })).status, 422);
});

test('a change of email address changes the login too', async () => {
  const mover = await addMember('Mover', { chapter: north });
  const values = { ...person, name: 'Mover', email: 'moved@example.com', category_id: mover.category_id };
  assert.equal((await admin.put(`/admin/members/${mover.id}`, values)).status, 200);
  assert.equal((await sql`select email from auth.users where id = ${mover.auth_id}`)[0].email, 'moved@example.com');
});

test('a list is imported only when every row is right', async () => {
  const good = { name: 'Row One', email: 'row1@example.com', phone: '98111 00021', category: 'Florist' };
  const bad = { name: 'Row Two', email: 'row1@example.com', phone: '12', category: 'florist' };
  const checked = await admin.post('/admin/members/import', { chapter: north.id, rows: [good, bad], save: true });
  assert.equal(checked.body.rows[1].problems.length, 3);
  assert.equal((await sql`select from members where email = 'row1@example.com'`).length, 0);
  const saved = await admin.post('/admin/members/import', { chapter: north.id, rows: [good], save: true });
  assert.equal(saved.body.saved, 1);
  assert.equal((await sql`select from categories where name = 'Florist'`).length, 1);
});

test('a name change waits for an admin', async () => {
  assert.equal((await member.post('/me/change-requests', { field: 'name', value: 'Better Name' })).status, 201);
  assert.equal((await member.get('/me')).body.name, 'Member');
  const { body: { requests, waiting } } = await admin.get('/admin/dashboard');
  assert.deepEqual(waiting, { applications: 0, payments: 0 });
  assert.equal((await admin.post(`/admin/change-requests/${requests[0].id}/answer`, { answer: 'approved' })).status, 200);
  assert.equal((await member.get('/me')).body.name, 'Better Name');
});

test('the daily reminders write each email once', async () => {
  const run = () => fetch(`${address}/api/daily`, { headers: { authorization: 'Bearer cron-secret-for-tests' } }).then(reply => reply.json());
  await sql`update members set renews_on = ${await dayFromNow(7)} where id = ${member.id}`;
  assert.ok((await run()).written > 0);
  assert.equal((await run()).written, 0);
});

test('a mailing reaches the chosen people, and wording can be changed and put back', async () => {
  const mailing = { subject: 'A notice', body: 'Hello all', to: [member.id], files: [{ name: 'a.txt', content: 'aGk=' }] };
  assert.ok((await admin.post('/admin/mailings', mailing)).status < 300);
  /* A mailing goes on after the answer, so it may need a moment */
  let written = [];
  for (let tries = 0; tries < 50 && !written.length; tries++) {
    await new Promise(done => setTimeout(done, 20));
    written = await sql`select to_email from emails where subject = 'A notice'`;
  }
  assert.deepEqual(written.map(row => row.to_email), [member.email]);
  assert.equal((await admin.post('/admin/mailings', { ...mailing, to: [] })).status, 422);
  assert.equal((await admin.put('/admin/wording/referral', { subject: 'New one', body: 'Text', active: 'yes' })).status, 200);
  assert.equal((await admin.delete('/admin/wording/referral')).status < 300, true);
});

test('finishing a course adds its learning hours once', async () => {
  const { body: { id } } = await admin.post('/admin/courses', { title: 'First steps', hours: 2 });
  await admin.post(`/admin/courses/${id}/lessons`, { title: 'One', body: 'Text' });
  await admin.post(`/admin/courses/${id}/lessons`, { title: 'Two', body: 'Text' });
  const lessons = async () => (await member.get(`/courses/${id}`)).body.lessons;
  const [one, two] = await lessons();
  await admin.post(`/admin/courses/${id}/lessons/${two.id}/up`);
  assert.deepEqual((await lessons()).map(lesson => lesson.title), ['Two', 'One']);
  await member.put(`/courses/lessons/${one.id}/done`);
  assert.equal((await member.get('/learning')).body.rows?.length ?? (await member.get('/learning')).body.length, 0);
  await member.put(`/courses/lessons/${two.id}/done`);
  await member.delete(`/courses/lessons/${two.id}/done`);
  await member.put(`/courses/lessons/${two.id}/done`);
  assert.equal((await sql`select hours from learning where member_id = ${member.id}`).length, 1);
});

test('goals, reviews, news and settings are saved', async () => {
  const at = '/chapters/north';
  const goal = { member: 'each', kind: 'referrals', target: 5, from_on: await dayFromNow(-3), to_on: await dayFromNow(30) };
  assert.equal((await admin.post(`${at}/goals`, goal)).status, 201);
  assert.ok((await admin.get(`${at}/goals`)).body.goals.length > 1);
  assert.equal((await admin.post(`${at}/goals`, { ...goal, to_on: goal.from_on })).status, 422);

  const { body: review } = await admin.get(`${at}/reviews`);
  assert.equal((await admin.put(`${at}/reviews`, { month: review.month, step: 'close', went_well: 'Much' })).status, 200);
  assert.equal((await admin.put(`${at}/reviews`, { month: review.month, step: 'save' })).status, 422, 'a closed review stays as it is');
  assert.equal((await admin.put(`${at}/reviews`, { month: review.month, step: 'open' })).status, 200);

  await admin.post(`${at}/news`, { title: 'Inside', body: 'Members only' });
  await admin.post(`${at}/news`, { title: 'Outside', body: 'For all', is_public: 'yes' });
  const open = JSON.stringify((await guest.get('/public/chapters/north')).body);
  assert.match(open, /Outside/);
  assert.doesNotMatch(open, /Members only/);

  const points = Object.fromEntries(['attendance', 'referrals', 'meets', 'visitors', 'learning', 'sponsors', 'business']
    .flatMap((key, index) => [[`worth-${key}`, index < 5 ? 20 : 0], [`full-${key}`, 10]]));
  assert.equal((await admin.put('/admin/settings/points', points)).status, 200);
  assert.equal((await admin.put('/admin/settings/points', { ...points, 'worth-learning': 30 })).status, 422);
  assert.equal((await admin.get(`${at}/scores`)).body.rows[0].parts[0].worth, 20);
});

test('questions to the helper are refused while it is switched off, but suggestions work', async () => {
  const { body } = await member.get('/helper');
  assert.equal(body.ready, false);
  assert.ok(body.steps.length > 0);
  assert.equal((await member.post('/helper/questions', { question: 'What now?' })).status, 422);
});
