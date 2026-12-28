/* Looking after chapters: regions, jobs, chapter money, renewals, training and the library */
import './support/with-payments.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addChapter, addMeeting, addMember, address, dayFromNow, guest, sql } from './support/api.js';

const [region] = await sql`insert into regions (name) values ('Delhi') returning id`;
const north = await addChapter('North', { region_id: region.id });
const south = await addChapter('South');
const admin = await addMember('Admin', { is_admin: true });
const manager = await addMember('Manager');
await sql`insert into region_managers ${sql({ member_id: manager.id, region_id: region.id })}`;
const head = await addMember('Head', { chapter: north, jobs: ['head'] });
const treasurer = await addMember('Treasurer', { chapter: north, jobs: ['money'], renews_on: await dayFromNow(20) });
const teacher = await addMember('Teacher', { chapter: north, jobs: ['learning'] });
const joining = await addMember('Joining', { chapter: north, jobs: ['joining'] });
const member = await addMember('Member', { chapter: north, renews_on: await dayFromNow(10) });
const outsider = await addMember('Outsider', { chapter: south, renews_on: await dayFromNow(10) });
await sql`insert into fees ${sql([
  { kind: 'renewal', amount: 900, chapter_id: null, region_id: null }, { kind: 'renewal', amount: 700, chapter_id: null, region_id: region.id },
])}`;
const at = '/chapters/north';

test('an admin plans regions and chapters, and a planned chapter stays private', async () => {
  assert.equal((await admin.post('/admin/regions', { name: 'delhi' })).status, 422);
  assert.equal((await admin.post('/admin/regions', { name: 'Punjab' })).status, 201);
  const regions = (await admin.get('/admin/regions')).body;
  assert.deepEqual(regions.map(row => [row.name, row.chapters, row.managers]), [['Delhi', ['North'], ['Manager']], ['Punjab', [], []]]);
  assert.equal((await admin.delete(`/admin/regions/${region.id}`)).status, 422);
  assert.equal((await admin.delete(`/admin/regions/${regions[1].id}`)).status, 204);

  const plan = { name: 'East', meeting_day: 2, meeting_time: '08:00', venue: 'Hall', region_id: region.id, stage: 'planned', starts_on: '2027-02-01', active: true };
  assert.equal((await admin.post('/admin/chapters', plan)).status, 201);
  assert.equal((await guest.get('/public/chapters/east')).status, 404);
  assert.ok(!(await guest.get('/public/chapters')).body.some(row => row.slug === 'east'));
  await manager.get('/chapters/east/dashboard');
  assert.equal((await sql`select from meetings w join chapters c on c.id = w.chapter_id where c.slug = 'east'`).length, 0);
  const { id } = (await sql`select id from chapters where slug = 'east'`)[0];
  assert.equal((await admin.put(`/admin/chapters/${id}`, { ...plan, stage: 'forming' })).status, 200);
  assert.equal((await guest.get('/public/chapters/east')).body.chapter.stage, 'forming');
});

test('the member form sets regions, advised chapters and who brought them', async () => {
  const form = { name: 'Adviser', email: 'adviser@example.com', phone: '9811100000', joined_on: '2026-01-01', jobs: [] };
  assert.equal((await admin.post('/admin/members', form)).status, 422);
  const { id } = (await admin.post('/admin/members', { ...form, advises: [north.id], sponsor_id: head.id })).body;
  const saved = (await admin.get(`/admin/members/${id}`)).body.member;
  assert.deepEqual([saved.advises, saved.regions, saved.sponsor_id], [[north.id], [], head.id]);
  await admin.put(`/admin/members/${id}`, { ...form, regions: [region.id] });
  assert.deepEqual((await admin.get(`/admin/members/${id}`)).body.member.advises, []);
  await admin.put(`/admin/members/${id}/status`, { status: 'left' });
  assert.deepEqual((await admin.get(`/admin/members/${id}`)).body.member.regions, []);
});

test('the regional manager hands out jobs, only to members of the chapter', async () => {
  const vacant = (await head.get(`${at}/team`)).body.jobs.find(row => row.job === 'visitors');
  assert.deepEqual(vacant.people, []);
  assert.equal((await manager.post(`${at}/team`, { member: outsider.id, job: 'visitors' })).status, 422);
  assert.equal((await manager.post(`${at}/team`, { member: member.id, job: 'king' })).status, 422);
  assert.equal((await manager.post(`${at}/team`, { member: member.id, job: 'visitors' })).status, 201);
  assert.equal((await member.get(`${at}/visitors`)).status, 200);
  assert.equal((await manager.delete(`${at}/team`, { member: member.id, job: 'visitors' })).status, 204);
  assert.equal((await member.get(`${at}/visitors`)).status, 403);
});

test('every chapter gets a health score with the part to work on', async () => {
  const { chapters, manages } = (await manager.get('/oversight')).body;
  assert.equal(manages, true);
  const { health } = chapters.find(row => row.slug === 'north');
  assert.ok(health.score >= 0 && health.score <= 100);
  assert.ok(['strong', 'steady', 'weak'].includes(health.level) && health.next.advice);
});

test('a renewal the chapter said no to cannot be paid', async () => {
  assert.equal((await joining.put(`${at}/renewals/${member.id}`, { answer: 'no' })).status, 422);
  assert.equal((await joining.put(`${at}/renewals/${outsider.id}`, { answer: 'yes' })).status, 422);
  assert.equal((await joining.put(`${at}/renewals/${member.id}`, { answer: 'no', note: 'Rarely comes' })).status, 200);
  assert.match((await member.get('/membership')).body.obstacle, /talk to you/);
  assert.equal((await member.post('/membership/renewal', { years: 1 })).status, 422);
  assert.equal((await treasurer.post(`${at}/money/renewals`, { member: member.id, years: 1, method: 'cash' })).status, 422);
  await joining.put(`${at}/renewals/${member.id}`, { answer: 'yes', note: '' });
  assert.equal((await member.get('/membership')).body.obstacle, null);
  assert.equal((await admin.put('/admin/settings/renewals', { renewal_needs_answer: 'yes' })).status, 200);
  assert.equal((await treasurer.post('/membership/renewal', { years: 1 })).status, 422);
  await admin.put('/admin/settings/renewals', {});
});

test('a treasurer records payments of their own chapter, at Vmitr’s price', async () => {
  assert.equal((await treasurer.post(`${at}/money/renewals`, { member: outsider.id, years: 1, method: 'cash' })).status, 422);
  assert.equal((await treasurer.post(`${at}/money/renewals`, { member: member.id, years: 1, amount: 1, method: 'upi', reference: 'UPI 1' })).status, 201);
  const { received, total, due } = (await treasurer.get(`${at}/money`)).body;
  assert.deepEqual([received.length, Number(total), due.length], [1, 700, 0]); /* the region's own price */
  assert.equal((await treasurer.get(`/payments/${received[0].id}/invoice`)).status, 200);
  assert.equal((await joining.get(`/payments/${received[0].id}/invoice`)).status, 404);

  await outsider.post('/membership/renewal', { years: 1 });
  const other = (await outsider.get('/membership')).body.payments[0];
  assert.equal(Number(other.total), 900);
  assert.equal((await treasurer.get(`/payments/${other.id}/invoice`)).status, 404);
  assert.equal((await treasurer.post(`${at}/money/payments/${other.id}/record`, { method: 'cash', paid_on: await dayFromNow(0) })).status, 422);
  await head.post('/membership/renewal', { years: 1 });
  const own = (await treasurer.get(`${at}/money`)).body.due[0];
  const { waiting } = (await admin.get('/admin/dashboard')).body;
  assert.ok(waiting.payments >= 2, 'the admin’s home page counts open payments');
  assert.equal((await treasurer.post(`${at}/money/payments/${own.id}/record`, { method: 'cash', paid_on: await dayFromNow(0) })).status, 200);
  assert.equal((await treasurer.get(`${at}/money/download?from=2020-01-01&to=2100-01-01`)).status, 200);
});

test('the money book keeps a balance', async () => {
  const entry = values => treasurer.post(`${at}/money/entries`, { happened_on: '2026-01-05', ...values });
  assert.equal((await entry({ direction: 'in', amount: '5,000', what: 'Collected for tea' })).status, 201);
  assert.equal((await entry({ direction: 'out', amount: 1200, what: 'Hall rent', happened_on: '2026-01-06' })).status, 201);
  assert.equal((await entry({ direction: 'out', amount: 0, what: 'Nothing' })).status, 422);
  const { book, balance } = (await treasurer.get(`${at}/money`)).body;
  assert.deepEqual([balance, book.map(row => row.balance)], [3800, [3800, 5000]]);
  assert.equal((await treasurer.delete(`${at}/money/entries/${book[1].id}`)).status, 204);
  assert.equal((await treasurer.get(`${at}/money`)).body.balance, -1200);
});

test('the education coordinator gives out courses, plans topics and adds hours', async () => {
  const [course] = await sql`insert into courses (title, hours, job) values ('First steps', 2, 'growth') returning id`;
  const due = await dayFromNow(2);
  const give = members => teacher.post(`${at}/education/assignments`, { course: course.id, members, due_on: due });
  assert.equal((await give([member.id])).status, 422); /* it has no lesson yet */
  const [lesson] = await sql`insert into lessons (course_id, position, title, body) values (${course.id}, 1, 'One', 'Text') returning id`;
  assert.equal((await give([outsider.id])).status, 422);
  assert.equal((await give([member.id, outsider.id])).status, 201);
  assert.equal((await member.get('/courses')).body[0].due_on, due);
  assert.equal((await member.get('/me/counts')).body.training, 1);
  assert.equal((await outsider.get('/courses')).body[0].due_on, null);
  await member.put(`/courses/lessons/${lesson.id}/done`);
  assert.equal((await member.get('/me/counts')).body.training, 0);
  const page = (await teacher.get(`${at}/education`)).body;
  assert.equal(page.assignments[0].finished, true);
  assert.equal((await teacher.put(`${at}/education/topics/${page.topics[0].id}`, { topic: 'How to ask' })).status, 200);
  assert.equal((await head.get(`${at}/meetings/${page.topics[0].id}/presentation`)).body.learning_topic, 'How to ask');
  const hours = { members: [head.id, outsider.id], kind: 'workshop', title: 'Clinic', hours: 2, learned_on: '2026-01-05' };
  assert.equal((await teacher.post(`${at}/education/hours`, hours)).status, 201);
  assert.equal((await sql`select from learning where title = 'Clinic'`).length, 1);
  assert.equal((await admin.post(`/admin/courses/${course.id}/assign`, { job: 'money', due_on: due })).status, 201);
  assert.equal((await treasurer.get('/courses')).body[0].due_on, due);
  assert.equal((await teacher.delete(`${at}/education/assignments/${page.assignments[0].id}`)).status, 204);
});

test('library papers open only for the people they are for', async () => {
  const file = { name: 'plan.pdf', content: Buffer.from('%PDF-1.4 made up').toString('base64') };
  assert.equal((await head.post(`${at}/library`, { title: 'Bad', audience: 'everyone', file: { ...file, name: 'page.html' } })).status, 422);
  assert.equal((await head.post(`${at}/library`, { title: 'Nothing', audience: 'everyone' })).status, 422);
  assert.equal((await head.post(`${at}/library`, { title: 'Our plan', audience: 'leaders', file })).status, 201);
  assert.equal((await admin.post('/admin/library', { title: 'Guide', audience: 'everyone', link: 'vmitr.example/guide' })).status, 201);
  const titles = async who => (await who.get('/library')).body.map(row => row.title);
  assert.deepEqual([await titles(member), await titles(teacher), await titles(outsider)], [['Guide'], ['Guide', 'Our plan'], ['Guide']]);
  const { id } = (await head.get(`${at}/library`)).body.rows[0];
  const statuses = await Promise.all([head, manager, member, outsider].map(async who => (await who.get(`/library/${id}/file`)).status));
  assert.deepEqual(statuses, [200, 200, 404, 404]);
  assert.match((await head.get(`/library/${id}/file`)).headers.get('content-disposition'), /^attachment/);
  assert.equal((await head.delete(`${at}/library/${id}`)).status, 204);
});

test('every report opens and downloads', async () => {
  await addMeeting(north, -1, { status: 'submitted' });
  const { kinds } = (await head.get(`${at}/reports`)).body;
  assert.ok(kinds.length >= 19);
  for (const page of ['reports', 'money']) {
    const { range } = (await admin.get(`${at}/${page}?from=2026-12-31&to=2026-01-01`)).body;
    assert.deepEqual(range, { from: '2026-01-01', to: '2026-12-31' }, `${page}: dates in the wrong order change places`);
  }
  for (const { key } of kinds) {
    assert.equal((await head.get(`${at}/reports?report=${key}`)).status, 200, key);
    assert.equal((await head.get(`${at}/reports/download?report=${key}&from=2020-01-01&to=2100-01-01`)).status, 200, key);
  }
});

test('the daily reminders write each new email once', async () => {
  const [meeting] = await sql`select id from meetings where status = 'submitted' and chapter_id = ${north.id}`;
  await sql`insert into attendance ${sql({ meeting_id: meeting.id, member_id: member.id, mark: 'absent' })}`;
  await sql`insert into referrals ${sql({
    chapter_id: north.id, giver_id: head.id, receiver_id: member.id, contact_name: 'Someone', given_on: await dayFromNow(-8),
  })}`;
  await sql`update payments set created_at = now() - interval '4 days' where member_id = ${outsider.id}`;
  await sql`update members set joined_on = (india_today() - interval '2 years')::date where id = ${teacher.id}`;
  await admin.post('/admin/emails/daily');
  const kinds = (await sql`select distinct kind from emails`).map(row => row.kind);
  for (const kind of ['absence', 'referral_waiting', 'payment_due', 'anniversary', 'training', 'training_due', 'renewal_check']) assert.ok(kinds.includes(kind), kind);
  assert.equal((await admin.post('/admin/emails/daily')).body.message, 'Nothing was due.');
});

test('pictures of a member’s work: up to six', async () => {
  const picture = Buffer.from('ffd8ffe000104a464946', 'hex');
  const headers = { authorization: `Bearer ${member.token}`, 'content-type': 'image/jpeg' };
  const add = () => fetch(`${address}/api/me/gallery`, { method: 'POST', headers, body: picture });
  for (let count = 0; count < 6; count += 1) assert.equal((await add()).status, 201);
  assert.equal((await add()).status, 422);
  const { gallery } = (await head.get(`/members/${member.id}`)).body.person;
  assert.equal(gallery.length, 6);
  await head.delete(`/me/gallery/${gallery[0]}`);
  assert.equal((await member.get('/me/options')).body.gallery.length, 6);
  await member.delete(`/me/gallery/${gallery[0]}`);
  assert.equal((await member.get('/me/options')).body.gallery.length, 5);
});
