/* What members can and cannot see or change of each other */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addChapter, addMeeting, addMember, dayFromNow, guest, sql } from './support/api.js';

const north = await addChapter('North');
const south = await addChapter('South');
const today = await dayFromNow(0);
const giver = await addMember('Giver', { chapter: north, pan: 'ABCDE1234F' });
const receiver = await addMember('Receiver', { chapter: north });
const third = await addMember('Third', { chapter: north });
const far = await addMember('Far', { chapter: south });
const head = await addMember('Head', { chapter: north, jobs: ['head'] });
const admin = await addMember('Admin', { is_admin: true });
const contact = { receiver: receiver.id, contact_name: 'A contact', contact_phone: '9811100055', heat: 3 };
const money = { kind: 'new', amount: 12345, received_on: today };

test('a referral belongs to its giver until the receiver starts on it', async () => {
  await giver.post('/referrals', contact);
  const [{ id }] = await sql`select id from referrals`;
  assert.equal((await third.get(`/referrals/${id}`)).status, 404);
  assert.equal((await third.delete(`/referrals/${id}`)).status, 422);
  assert.equal((await giver.patch(`/referrals/${id}/status`, { status: 'won' })).status, 422, 'the giver cannot move it');
  assert.equal((await receiver.patch(`/referrals/${id}/status`, { status: 'contacted' })).status, 200);
  assert.equal((await giver.put(`/referrals/${id}`, contact)).status, 422);
  assert.equal((await receiver.get('/referrals')).body.length, 1);
  assert.equal((await third.get('/referrals')).body.length, 0);
});

test('members of another chapter can be referred only once they are connected', async () => {
  const toFar = { ...contact, receiver: far.id };
  assert.equal((await giver.post('/referrals', toFar)).status, 422);
  assert.equal((await giver.post(`/connections/${far.id}`)).status, 201);
  assert.equal((await giver.post(`/connections/${far.id}/accept`)).status, 204);
  assert.equal((await giver.post('/referrals', toFar)).status, 422, 'the one who asked cannot accept');
  await far.post(`/connections/${giver.id}/accept`);
  assert.equal((await giver.post('/referrals', toFar)).status, 201);
  assert.equal((await giver.post(`/connections/${receiver.id}`)).status, 422, 'the same chapter is connected already');
});

test('nobody sees another member’s business amounts', async () => {
  const [{ id: referral }] = await sql`select id from referrals where receiver_id = ${receiver.id}`;
  assert.equal((await receiver.post('/business', { ...money, referral })).status, 201);
  assert.equal((await sql`select status from referrals where id = ${referral}`)[0].status, 'won');
  assert.equal((await third.post('/business', { ...money, referral })).status, 422, 'only the receiver can use a referral');
  const thanks = await giver.get('/business?view=thanks');
  assert.equal(thanks.body.length, 1);
  assert.doesNotMatch(JSON.stringify(thanks.body), /12345/);

  const total = async () => (await head.get('/chapters/north/dashboard')).body.overview.business;
  assert.deepEqual(await total(), { open: false, split: false, kinds: ['new', 'repeat', 'introduction'] });
  await giver.post('/business', { ...money, giver: third.id });
  assert.equal((await total()).open, false, 'two members are not enough');
  await third.post('/business', { ...money, giver: 'other', giver_name: 'A friend' });
  assert.equal((await total()).total, 12345 * 3);
  await head.post('/business', { ...money, kind: 'repeat', giver: third.id });
  const split = await total();
  assert.equal(split.total, 12345 * 4);
  assert.equal(split.split, false, 'one member’s repeat business stays hidden');
  assert.equal(split.repeat, undefined);
  assert.equal(split.new, undefined);
  const report = (await head.get('/chapters/north/reports?report=business')).body;
  assert.deepEqual(report.rows, [['Total', 12345 * 4]]);
});

test('tax numbers never leave the member’s own profile', async () => {
  assert.equal((await giver.get('/me')).body.pan, 'ABCDE1234F');
  for (const who of [third, head]) {
    assert.doesNotMatch(JSON.stringify((await who.get(`/members/${giver.id}`)).body), /ABCDE1234F/);
  }
  assert.doesNotMatch(JSON.stringify((await head.get('/chapters/north/members')).body), /ABCDE1234F/);
});

test('messages are only for the two people in them', async () => {
  assert.equal((await giver.post(`/messages/${receiver.id}`, { body: 'Hello there' })).status, 201);
  await giver.post(`/messages/${receiver.id}`, { body: 'And again' });
  assert.equal((await receiver.get('/messages')).body[0].unread, 2);
  assert.equal((await receiver.get(`/messages/${giver.id}`)).body.rows.length, 2);
  assert.equal((await receiver.get('/messages')).body[0].unread, 0);
  assert.equal((await third.get(`/messages/${giver.id}`)).body.rows.length, 0);
  assert.equal((await sql`select from emails where kind = 'message'`).length, 1, 'one email a day for each sender');
  assert.equal((await giver.post(`/messages/${giver.id}`, { body: 'Me' })).status, 422);
});

test('a closed group is only for the people in it', async () => {
  const { body: { id } } = await giver.post('/groups', { name: 'Closed group', is_open: 'no' });
  await giver.post(`/groups/${id}/posts`, { body: 'For the group' });
  await third.post(`/groups/${id}/join`);
  assert.equal((await third.get(`/groups/${id}`)).status, 404, 'asking is not enough');
  assert.equal((await third.post(`/groups/${id}/posts`, { body: 'Hi' })).status, 422);
  assert.equal((await third.post(`/groups/${id}/people/${third.id}/accept`)).status, 422, 'only the owner lets people in');
  await giver.post(`/groups/${id}/people/${third.id}/accept`);
  const { body } = await third.get(`/groups/${id}`);
  assert.equal(body.posts.length, 1);
  await receiver.delete(`/groups/posts/${body.posts[0].id}`);
  assert.equal((await third.get(`/groups/${id}`)).body.posts.length, 1, 'others cannot delete a post');
  assert.equal((await giver.post(`/groups/${id}/leave`)).status, 422);
  assert.equal((await third.delete(`/groups/${id}`)).status, 422);
  assert.equal((await receiver.post('/groups', { name: 'closed GROUP' })).status, 422, 'names are used once');
});

test('a testimonial can be hidden by the person it is about, and by nobody else', async () => {
  await receiver.post('/testimonials', { member: giver.id, text: 'Very reliable' });
  const shown = async () => (await third.get(`/members/${giver.id}`)).body.testimonials.length;
  const { body: { rows: [row] } } = await giver.get('/testimonials?view=received');
  assert.equal(await shown(), 1);
  await receiver.patch(`/testimonials/${row.id}`, { shown: 'no' });
  assert.equal(await shown(), 1, 'the writer cannot decide it');
  await giver.patch(`/testimonials/${row.id}`, { shown: 'no' });
  assert.equal(await shown(), 0);
});

test('one-to-ones count for both, but only the one who entered it can change it', async () => {
  const meet = { other: receiver.id, met_on: today, notes: 'Our notes' };
  assert.equal((await giver.post('/one-to-ones', meet)).status, 201);
  assert.equal((await receiver.post('/one-to-ones', { ...meet, other: giver.id })).status, 422, 'the same meeting is entered once');
  const [{ id }] = await sql`select id from one_to_ones`;
  assert.equal((await receiver.get('/one-to-ones')).body.length, 1);
  assert.equal((await receiver.delete(`/one-to-ones/${id}`)).status, 422);
});

test('the public pages give away nothing private', async () => {
  await addMeeting(north, 3);
  const booking = {
    meeting: (await guest.get('/public/chapters/north/visits')).body.meetings[0].id,
    name: 'A Visitor', company: 'Visitor Works', business_type: 'Tailor', phone: '9811100099', consent: 'yes',
  };
  const first = await guest.post('/public/chapters/north/visits', booking);
  const again = await guest.post('/public/chapters/north/visits', booking);
  assert.equal(first.status, 201);
  assert.deepEqual(again.body, first.body, 'a second booking gives nothing away');
  assert.equal((await sql`select from visitors`).length, 1);
  await guest.post('/public/chapters/north/visits', { ...booking, phone: '9811100098', website: 'http://spam.example' });
  assert.equal((await sql`select from visitors`).length, 1, 'bots are ignored');
  const page = JSON.stringify((await guest.get('/public/chapters/north')).body);
  assert.doesNotMatch(page, /@example\.com|\+91|ABCDE1234F/);
  assert.equal((await guest.get(`/cards/${giver.invite_code}`)).status, 404, 'a card is private until it is switched on');
  await giver.put('/me/card', { card_public: 'yes' });
  assert.equal((await guest.get(`/cards/${giver.invite_code}`)).status, 200);
});

test('a former member’s details can be erased, but only after they left', async () => {
  assert.equal((await admin.post(`/admin/members/${far.id}/erase`, { confirm: 'ERASE' })).status, 422);
  await admin.put(`/admin/members/${far.id}/status`, { status: 'left' });
  assert.equal((await admin.post(`/admin/members/${far.id}/erase`, { confirm: 'yes' })).status, 422);
  assert.equal((await admin.post(`/admin/members/${far.id}/erase`, { confirm: 'ERASE' })).status, 204);
  const [gone] = await sql`select name, email, phone from members where id = ${far.id}`;
  assert.deepEqual({ ...gone }, { name: 'Former member', email: null, phone: '' });
});
