/* Who may open what. Every protected address is tried by everyone who should be refused, and read by everyone who may. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { addChapter, addMeeting, addMember, guest, sql } from './support/api.js';

const [region] = await sql`insert into regions (name) values ('Delhi') returning id`;
const north = await addChapter('North', { region_id: region.id });
const south = await addChapter('South');
const meeting = await addMeeting(north, -1);

const people = { guest, member: await addMember('Member', { chapter: north }) };
const jobs = ['head', 'meetings', 'visitors', 'joining', 'growth', 'page', 'money', 'learning'];
for (const job of jobs) {
  people[job] = await addMember(`The ${job}`, { chapter: north, jobs: [job] });
}
people.otherHead = await addMember('Other head', { chapter: south, jobs: ['head'] });
people.admin = await addMember('Admin', { is_admin: true });
people.region = await addMember('Regional manager');
await sql`insert into region_managers ${sql({ member_id: people.region.id, region_id: region.id })}`;
people.adviser = await addMember('Adviser', { chapter: south });
await sql`insert into chapter_advisers ${sql({ member_id: people.adviser.id, chapter_id: north.id })}`;
const everyone = Object.keys(people);
const id = randomUUID();

/* [method, address under /chapters/north, the job it needs]. The head, the regional manager and admins can do every job.
   An adviser can look at everything except money and joining. */
const chapterRoutes = [
  ['get', '', 'any'], ['get', '/dashboard', 'any'], ['get', '/meetings', 'any'], ['get', `/meetings/${meeting.id}`, 'any'],
  ['get', `/meetings/${meeting.id}/presentation`, 'any'], ['get', '/members', 'any'], ['get', '/visitors', 'any'], ['get', '/scores', 'any'],
  ['put', `/meetings/${id}/draft`, 'meetings'], ['post', `/meetings/${id}/submit`, 'meetings'], ['post', `/meetings/${id}/holiday`, 'meetings'],
  ['post', `/meetings/${id}/summary`, 'meetings'], ['get', '/reports', 'meetings'],
  ['get', '/reports/download?report=attendance&from=2026-01-01&to=2026-12-31', 'meetings'],
  ['post', `/meetings/${id}/reopen`, 'head'], ['get', '/reviews', 'head'], ['put', '/reviews', 'head'],
  ['post', '/visitors', 'visitors'], ['patch', `/visitors/${id}/status`, 'visitors'],
  ['get', '/applications', 'joining'], ['get', `/applications/${id}`, 'joining'], ['post', `/applications/${id}/review`, 'joining'],
  ['get', '/mentoring', 'joining'], ['post', '/mentoring', 'joining'], ['delete', `/mentoring/${id}`, 'joining'],
  ['get', '/speakers', 'growth'], ['put', `/speakers/${id}`, 'growth'], ['get', '/goals', 'growth'], ['post', '/goals', 'growth'],
  ['delete', `/goals/${id}`, 'growth'], ['get', '/open-categories', 'growth'],
  ['get', '/team', 'any'], ['get', '/library', 'page'], ['post', '/library', 'page'], ['delete', `/library/${id}`, 'page'],
  ['get', '/renewals', 'joining'], ['put', `/renewals/${id}`, 'joining'],
  ['get', '/money', 'money'], ['get', '/money/download?what=book', 'money'], ['post', `/money/payments/${id}/record`, 'money'],
  ['post', '/money/renewals', 'money'], ['post', '/money/entries', 'money'], ['delete', `/money/entries/${id}`, 'money'],
  ['get', '/education', 'learning'], ['post', '/education/assignments', 'learning'], ['delete', `/education/assignments/${id}`, 'learning'],
  ['put', `/education/topics/${id}`, 'learning'], ['post', '/education/hours', 'learning'],
  ['put', '/about', 'page'], ['get', '/news', 'page'], ['post', '/news', 'page'], ['put', `/news/${id}`, 'page'], ['delete', `/news/${id}`, 'page'],
];

const adminRoutes = [
  ['get', '/dashboard'], ['get', '/analytics'], ['get', '/activity'], ['get', '/members'], ['get', '/members/options'], ['post', '/members'],
  ['get', `/members/${people.member.id}`], ['put', `/members/${id}`], ['post', `/members/${id}/invite`], ['put', `/members/${id}/status`],
  ['post', `/members/${id}/erase`], ['get', '/members/import'], ['post', '/members/import'], ['post', `/change-requests/${id}/answer`],
  ['get', '/chapters'], ['post', '/chapters'], ['get', `/chapters/${north.id}`], ['put', `/chapters/${id}`], ['get', '/categories'],
  ['post', '/categories'], ['put', `/categories/${id}`], ['get', '/applications'], ['delete', `/applications/${id}`], ['get', '/payments'],
  ['get', '/payments/download?from=2026-04-01&to=2027-03-31'], ['post', `/payments/${id}/record`], ['post', '/payments/renewals'],
  ['post', `/payments/${id}/cancel`], ['get', '/fees'], ['post', '/fees'], ['delete', `/fees/${id}`], ['get', '/settings'],
  ['put', '/settings/seller'], ['put', '/settings/points'], ['put', '/settings/renewals'], ['get', '/regions'], ['post', '/regions'], ['put', `/regions/${id}`],
  ['delete', `/regions/${id}`], ['get', '/chapters/options'], ['get', '/library'], ['post', '/library'], ['delete', `/library/${id}`],
  ['post', `/courses/${id}/assign`], ['put', '/settings/agenda'], ['get', '/events'], ['post', '/events'],
  ['put', `/events/${id}`], ['post', `/events/${id}/cancel`], ['put', `/events/${id}/came`], ['get', '/courses'], ['post', '/courses'],
  ['put', `/courses/${id}`], ['post', `/courses/${id}/lessons`], ['put', `/courses/${id}/lessons/${id}`],
  ['post', `/courses/${id}/lessons/${id}/up`], ['delete', `/courses/${id}/lessons/${id}`], ['get', '/news'], ['post', '/news'],
  ['put', `/news/${id}`], ['delete', `/news/${id}`], ['get', '/emails'], ['post', '/emails/daily'], ['get', '/mailings'], ['post', '/mailings'],
  ['get', '/wording'], ['put', '/wording/referral'], ['delete', '/wording/referral'],
];

const memberRoutes = [
  ['get', '/dashboard'], ['get', '/referrals'], ['get', '/business'], ['get', '/business/form'], ['get', '/one-to-ones'], ['get', '/learning'],
  ['get', '/history'], ['get', '/history/download'], ['get', '/meetings'], ['get', '/visitors'], ['get', '/membership'], ['get', '/testimonials'],
  ['get', '/connections'], ['get', '/helper'], ['get', '/members/colleagues'],
];
/* These also work for a Vmitr admin who is in no chapter */
const signedInRoutes = [
  ['get', '/me'], ['get', '/me/counts'], ['get', '/me/options'], ['get', '/members'], ['get', `/members/${people.member.id}`], ['get', '/groups'],
  ['get', '/messages'], ['get', '/events'], ['get', '/courses'], ['get', '/news'], ['get', '/library'],
];

/* Tries one address as everyone. `allowed` lists who may use it. */
async function check(method, path, allowed) {
  for (const who of everyone) {
    const { status, body } = await people[who][method](path, method === 'get' ? undefined : {});
    const what = `${who}: ${method.toUpperCase()} ${path} gave ${status} ${body?.error ?? ''}`;
    if (who === 'guest') assert.equal(status, 401, what);
    else if (!allowed.includes(who)) assert.equal(status, 403, what);
    else if (method === 'get') assert.ok(status === 200 || (path.includes(id) && status === 404), what);
    else assert.ok(![401, 403, 500].includes(status), what);
  }
}

test('chapter pages open only for the job they need, in the leader’s own chapter', async () => {
  for (const [method, path, job] of chapterRoutes) {
    await check(method, `/chapters/north${path}`, [
      'head', 'admin', 'region', ...(job === 'any' ? jobs : [job]), ...(method === 'get' && !['money', 'joining'].includes(job) ? ['adviser'] : []),
    ]);
  }
});

test('only admins and the regional manager approve applications and hand out jobs', async () => {
  for (const [method, path] of [['post', `/applications/${id}/approve`], ['post', '/team'], ['delete', '/team']]) {
    await check(method, `/chapters/north${path}`, ['admin', 'region']);
  }
});

test('several chapters at once, only for the people who look after them', async () => {
  for (const path of ['', '/teams']) await check('get', `/oversight${path}`, ['admin', 'region', 'adviser']);
  for (const path of ['/applications', '/payments']) await check('get', `/oversight${path}`, ['admin', 'region']);
  const seen = async who => (await people[who].get('/oversight')).body.chapters.map(chapter => chapter.name);
  assert.deepEqual([await seen('admin'), await seen('region'), await seen('adviser')], [['North', 'South'], ['North'], ['North']]);
  for (const who of ['region', 'adviser']) assert.equal((await people[who].get('/chapters/south/dashboard')).status, 403);
});

test('admin pages open only for admins', async () => {
  for (const [method, path] of adminRoutes) await check(method, `/admin${path}`, ['admin']);
});

test('member pages need a sign-in, and a chapter where they are about one', async () => {
  const inChapter = everyone.filter(who => !['guest', 'admin', 'region'].includes(who));
  for (const [method, path] of memberRoutes) await check(method, path, inChapter);
  assert.equal((await people.admin.get('/referrals')).body.code, 'no_chapter');
  for (const [method, path] of signedInRoutes) await check(method, path, everyone.slice(1));
});

test('unknown addresses, chapters and ids are not found', async () => {
  assert.equal((await guest.get('/nothing-here')).status, 404);
  assert.equal((await people.admin.get('/chapters/nowhere/dashboard')).status, 404);
  assert.equal((await people.admin.get('/admin/members/not-an-id')).status, 404);
  assert.equal((await people.member.get(`/members/${id}`)).status, 404);
});

test('notes and attendance are only for the leaders who run meetings', async () => {
  await people.meetings.put(`/chapters/north/meetings/${meeting.id}/draft`, {
    notes: 'Private note', attendance: [{ member_id: people.member.id, mark: 'absent' }],
  });
  const seen = (await people.visitors.get(`/chapters/north/meetings/${meeting.id}`)).body;
  assert.equal(seen.meeting.notes, '');
  assert.deepEqual(seen.members, []);
  const full = (await people.meetings.get(`/chapters/north/meetings/${meeting.id}`)).body;
  assert.equal(full.meeting.notes, 'Private note');
  assert.equal(full.members.find(row => row.id === people.member.id).mark, 'absent');
});

test('the daily reminders need the timer’s secret', async () => {
  assert.equal((await guest.get('/daily')).status, 401);
  assert.equal((await people.admin.get('/daily')).status, 401);
});
