import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addChapter, addMeeting, addMember, dayFromNow, sql } from './support/api.js';

const north = await addChapter('North');
const south = await addChapter('South');
const earlier = await addMeeting(north, -8);
const meeting = await addMeeting(north, -1);
const head = await addMember('Head', { chapter: north, jobs: ['head'] });
const lead = await addMember('Lead', { chapter: north, jobs: ['meetings'] });
const member = await addMember('Member', { chapter: north });
const stranger = await addMember('Stranger', { chapter: south });
const at = `/chapters/north/meetings/${meeting.id}`;
const everyone = mark => [head, lead, member].map(({ id }) => ({ member_id: id, mark }));

test('attendance is saved as a draft, for members of the chapter only', async () => {
  const attendance = [{ member_id: member.id, mark: 'late' }, { member_id: stranger.id, mark: 'present' }];
  assert.equal((await lead.put(`${at}/draft`, { attendance, notes: 'First note' })).status, 200);
  const rows = await sql`select member_id, mark from attendance where meeting_id = ${meeting.id}`;
  assert.deepEqual(rows.map(row => ({ ...row })), [{ member_id: member.id, mark: 'late' }]);
  assert.equal((await lead.put(`${at}/draft`, { attendance: [{ member_id: member.id, mark: 'sleeping' }] })).status, 422);
});

test('submitting needs a mark for everyone, in the order of the meetings', async () => {
  assert.match((await lead.post(`${at}/submit`, { attendance: [{ member_id: member.id, mark: 'late' }] })).body.error, /2 members still need a mark/);
  const unnamed = [...everyone('present').slice(1), { member_id: head.id, mark: 'substitute' }];
  assert.match((await lead.post(`${at}/submit`, { attendance: unnamed })).body.error, /name of Head’s substitute/);
  await lead.put(`/chapters/north/meetings/${earlier.id}/draft`, { attendance: everyone('present') });
  assert.match((await lead.post(`${at}/submit`, { attendance: everyone('present') })).body.error, /submit that one first/);
  assert.equal((await lead.post(`/chapters/north/meetings/${earlier.id}/submit`, { attendance: everyone('present') })).status, 200);
});

test('a submitted meeting is locked, and closes the week’s entries', async () => {
  const entry = {
    receiver: head.id, contact_name: 'A contact', contact_phone: '9811100055', heat: 3,
  };
  assert.equal((await member.post('/referrals', entry)).status, 201);
  const [{ id }] = await sql`update referrals set given_on = ${meeting.held_on} returning id`;
  assert.equal((await member.put(`/referrals/${id}`, { ...entry, note: 'Changed' })).status, 200);
  assert.equal((await lead.post(`${at}/submit`, { attendance: everyone('present'), notes: 'Done' })).status, 200);
  assert.equal((await member.put(`/referrals/${id}`, entry)).status, 422);
  assert.equal((await member.delete(`/referrals/${id}`)).status, 422);
  assert.match((await lead.put(`${at}/draft`, { attendance: [] })).body.error, /locked/);
  assert.equal((await lead.get(at)).body.entries.find(row => row.id === member.id).referrals, 1);
});

test('only the chapter head unlocks, and only the latest meeting', async () => {
  assert.equal((await lead.post(`${at}/reopen`)).status, 403);
  assert.match((await head.post(`/chapters/north/meetings/${earlier.id}/reopen`)).body.error, /latest/);
  assert.equal((await head.post(`${at}/reopen`)).status, 200);
  const [referral] = await sql`select id from referrals`;
  assert.equal((await member.delete(`/referrals/${referral.id}`)).status, 204, 'its entries can be changed again');
  await lead.post(`${at}/submit`, { attendance: everyone('present') });
});

test('the summary goes to each member once', async () => {
  assert.match((await lead.post(`${at}/summary`)).body.message, /3 members/);
  assert.equal((await lead.post(`${at}/summary`)).status, 422);
  assert.equal((await sql`select from emails where kind = 'summary'`).length, 3);
});

test('a member names a substitute for a coming meeting of their own chapter', async () => {
  const { body } = await member.get('/meetings');
  const next = body.coming[0];
  const substitute = { name: 'A Friend', phone: '9811100066' };
  assert.equal((await member.put(`/meetings/${next.id}/substitute`, substitute)).status, 200);
  assert.equal((await member.get('/meetings')).body.coming[0].substitute_name, 'A Friend');
  assert.equal((await stranger.put(`/meetings/${next.id}/substitute`, substitute)).status, 422);
  assert.equal((await member.put(`/meetings/${meeting.id}/substitute`, substitute)).status, 422, 'not for a past meeting');
  assert.equal((await member.delete(`/meetings/${next.id}/substitute`)).status, 200);
  assert.equal((await lead.put(`/chapters/north/meetings/${next.id}/draft`, { attendance: [] })).status, 422, 'attendance has to wait for the day');
});

test('a holiday is not possible while visitors are booked', async () => {
  const { body: { coming: [next] } } = await member.get('/meetings');
  await member.post('/visitors', { meeting: next.id, name: 'A Visitor', phone: '9811100088' });
  assert.match((await lead.post(`/chapters/north/meetings/${next.id}/holiday`, {})).body.error, /Visitors are booked/);
  await sql`delete from visitors`;
  assert.equal((await lead.post(`/chapters/north/meetings/${next.id}/holiday`, { notes: 'Festival' })).status, 200);
});

test('speakers are asked by email and answer themselves', async () => {
  const { body: { meetings: [next] } } = await head.get('/chapters/north/speakers');
  assert.equal((await head.put(`/chapters/north/speakers/${next.id}`, { member: member.id, topic: '' })).status, 200);
  assert.equal((await head.put(`/chapters/north/speakers/${next.id}`, { member: stranger.id })).status, 422);
  assert.equal((await lead.put(`/speakers/${next.id}`, { status: 'confirmed', topic: 'Not mine' })).status, 422);
  assert.equal((await member.put(`/speakers/${next.id}`, { status: 'confirmed', topic: 'My trade' })).status, 200);
  assert.equal((await sql`select from emails where kind = 'speaker'`).length, 1);
  assert.equal((await head.get(`/chapters/north/meetings/${next.id}/presentation`)).body.speaker.topic, 'My trade');
});

test('changing the meeting day plans the coming meetings again', async () => {
  const admin = await addMember('Admin', { is_admin: true });
  const { id: _, slug: __, created_at: ___, about: ____, ...chapter } = north;
  const day = (north.meeting_day + 2) % 7;
  const saved = await admin.put(`/admin/chapters/${north.id}`, { ...chapter, map_link: '', active: 'yes', meeting_day: day, venue: 'New Hall' });
  assert.equal(saved.status, 200, saved.body.error);
  await head.get('/chapters/north/meetings');
  const planned = await sql`
    select extract(dow from held_on)::int as day, venue from meetings
    where chapter_id = ${north.id} and status = 'planned' and held_on > ${await dayFromNow(0)}`;
  assert.ok(planned.length >= 4);
  assert.ok(planned.every(row => row.venue === 'New Hall'));
  assert.ok(planned.filter(row => row.day === day).length >= 4);
});
