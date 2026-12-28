import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import './support/with-payments.js';
import { addChapter, addMember, address, dayFromNow, guest, sql } from './support/api.js';

const north = await addChapter('North');
const admin = await addMember('Admin', { is_admin: true });
const member = await addMember('Member', { chapter: north, renews_on: await dayFromNow(20) });
const other = await addMember('Other', { chapter: north, renews_on: await dayFromNow(-40) });
const [category] = await sql`insert into categories (name) values ('Baker') returning id`;
const price = { chapter: '', years: 1, starts_on: '2026-01-01' };
const seller = {
  legal_name: 'Test Seller', address: 'Example Road', gstin: '07ABCDE1234F1Z5', sac: '999599', gst_percent: '18', invoice_prefix: 'VM', late_days: 10,
};
const form = {
  category: category.id, name: 'Applicant', company: 'Applicant Bakery', email: 'applicant@example.com', phone: '9811100077',
  about: 'Bread', consent: 'yes',
};
const paymentOf = async (column, id) => (await sql`select * from payments where ${sql(column)} = ${id} order by created_at desc limit 1`)[0];

test('an admin sets the seller’s details and the fees', async () => {
  assert.equal((await admin.put('/admin/settings/seller', seller)).status, 200);
  for (const fee of [{ kind: 'joining', amount: 10000 }, { kind: 'renewal', amount: 8000 }, { kind: 'late', amount: 500 }]) {
    assert.equal((await admin.post('/admin/fees', { ...price, ...fee })).status, 201);
  }
});

test('an application is approved, paid, and becomes a member with an invoice', async () => {
  const page = await guest.get('/public/chapters/north/applications');
  assert.match(page.body.fees[0].text, /₹10,000 plus 18% GST, ₹11,800\.00 in all/);
  assert.match((await guest.post('/public/chapters/north/applications', { ...form, consent: undefined })).body.error, /privacy notice/i);
  const { body: { code } } = await guest.post('/public/chapters/north/applications', form);
  assert.ok(code);
  assert.match((await guest.post('/public/chapters/north/applications', form)).body.error, /already have an open application/);

  const [{ id }] = await sql`select id from applications`;
  await admin.post(`/chapters/north/applications/${id}/review`, { step: 'recommended', note: 'Private leader note' });
  const seen = await guest.get(`/public/applications/${code}`);
  assert.equal(seen.body.application.status, 'recommended');
  assert.doesNotMatch(JSON.stringify(seen.body), /Private leader note|9811100077/);

  const approved = await admin.post(`/chapters/north/applications/${id}/approve`, { category: category.id });
  assert.match(approved.body.message, /can pay now/);
  const payment = await paymentOf('application_id', id);
  assert.equal(Number(payment.total), 11800);
  assert.equal((await sql`select from members where email = 'applicant@example.com'`).length, 0, 'nobody joins before paying');

  /* The private code is the key to pay */
  assert.equal((await guest.post(`/payments/${payment.id}/pretend`, { code: 'wrong' })).status, 422);
  assert.equal((await member.post(`/payments/${payment.id}/pretend`, {})).status, 422);
  assert.equal((await guest.post(`/payments/${payment.id}/pretend`, { code })).status, 204);
  assert.equal((await guest.post(`/payments/${payment.id}/pretend`, { code })).status, 422, 'it cannot be paid twice');

  const [joined] = await sql`select * from members where email = 'applicant@example.com'`;
  assert.equal(joined.chapter_id, north.id);
  assert.equal(joined.renews_on.slice(5), (await dayFromNow(0)).slice(5));
  assert.equal((await sql`select from emails where kind = 'invitation'`).length, 1);

  const invoice = (await guest.get(`/payments/${payment.id}/invoice?code=${code}`)).body;
  assert.match(invoice.invoice_no, /^VM\/\d\d-\d\d\/0001$/);
  assert.deepEqual(invoice.invoice.tax.map(([name, , amount]) => [name, amount]), [['CGST', 900], ['SGST', 900]]);
  assert.equal(invoice.track_code, undefined);
  assert.equal((await guest.get(`/payments/${payment.id}/invoice`)).status, 404);
  assert.equal((await member.get(`/payments/${payment.id}/invoice`)).status, 404);
  assert.equal((await admin.get(`/payments/${payment.id}/invoice`)).status, 200);
});

test('a renewal continues from the old date, and a late one costs more', async () => {
  const { body: page } = await member.get('/membership');
  assert.equal(page.prices[0].amount, 8000);
  assert.equal((await member.post('/membership/renewal', { years: 2 })).status, 422, 'there is no price for two years');
  await member.post('/membership/renewal', { years: 1 });
  await member.post('/membership/renewal', { years: 1 });
  assert.equal((await sql`select from payments where member_id = ${member.id} and status = 'due'`).length, 1, 'only one renewal is open');
  const payment = await paymentOf('member_id', member.id);
  assert.equal((await other.post(`/payments/${payment.id}/pretend`, {})).status, 422, 'nobody pays or sees another member’s renewal');
  assert.equal((await member.post(`/payments/${payment.id}/pretend`, {})).status, 204);
  const [after] = await sql`select renews_on from members where id = ${member.id}`;
  assert.equal(Number(after.renews_on.slice(0, 4)), Number(member.renews_on.slice(0, 4)) + 1);
  assert.equal(after.renews_on.slice(5), member.renews_on.slice(5));

  await other.post('/membership/renewal', { years: 1 });
  const late = await paymentOf('member_id', other.id);
  assert.equal(Number(late.amount), 8500);
  assert.match(late.label, /late fee/);
});

/* Razorpay itself is replaced here, so no request leaves this computer */
const razorpay = { orders: 0, payment: null, captured: 0 };
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith('https://api.razorpay.com/')) return realFetch(url, options);
  if (String(url).endsWith('/orders')) return Response.json({ id: `order_${++razorpay.orders}` });
  if (String(url).endsWith('/capture')) { razorpay.captured += 1; razorpay.payment.status = 'captured'; }
  return Response.json(razorpay.payment);
};
const sign = (text, secret) => createHmac('sha256', secret).update(text).digest('hex');

test('an online payment counts only with Razorpay’s signature and the full amount', async () => {
  const payment = await paymentOf('member_id', other.id);
  const order = (await other.post(`/payments/${payment.id}/order`, {})).body;
  assert.equal(order.key, 'rzp_test');
  assert.equal((await other.post(`/payments/${payment.id}/order`, {})).body.order_id, order.order_id, 'the same order is used again');
  const answer = signature => ({ razorpay_order_id: order.order_id, razorpay_payment_id: 'pay_1', razorpay_signature: signature });
  const good = answer(sign(`${order.order_id}|pay_1`, 'razorpay-secret'));

  assert.equal((await other.post(`/payments/${payment.id}/confirm`, answer('00'))).status, 422);
  razorpay.payment = { order_id: order.order_id, amount: 100, status: 'captured' };
  assert.equal((await other.post(`/payments/${payment.id}/confirm`, good)).status, 422, 'the wrong amount is refused');
  assert.equal((await paymentOf('member_id', other.id)).status, 'due');

  razorpay.payment = { order_id: order.order_id, amount: Math.round(payment.total * 100), status: 'authorized' };
  assert.equal((await other.post(`/payments/${payment.id}/confirm`, good)).status, 204);
  assert.equal(razorpay.captured, 1);
  const paid = await paymentOf('member_id', other.id);
  assert.equal(paid.status, 'paid');
  assert.equal(paid.method, 'online');
});

test('Razorpay’s own report needs the right signature, and counts once', async () => {
  const buyer = await addMember('Buyer', { chapter: north, renews_on: await dayFromNow(5) });
  await buyer.post('/membership/renewal', { years: 1 });
  const payment = await paymentOf('member_id', buyer.id);
  const { body: { order_id } } = await buyer.post(`/payments/${payment.id}/order`, {});
  const body = JSON.stringify({
    event: 'payment.captured', payload: { payment: { entity: { id: 'pay_2', order_id, amount: Math.round(payment.total * 100) } } },
  });
  const report = signature => realFetch(`${address}/api/razorpay`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature }, body,
  });
  assert.equal((await report(sign(body, 'a wrong secret'))).status, 400);
  assert.equal((await paymentOf('member_id', buyer.id)).status, 'due');
  assert.equal((await report(sign(body, 'webhook-secret'))).status, 200);
  assert.equal((await report(sign(body, 'webhook-secret'))).status, 200);
  assert.equal((await paymentOf('member_id', buyer.id)).status, 'paid');
  const [{ renews_on: until }] = await sql`select renews_on from members where id = ${buyer.id}`;
  assert.equal(Number(until.slice(0, 4)), Number(buyer.renews_on.slice(0, 4)) + 1, 'one payment adds one year');
});

test('an admin records cash, and invoice numbers have no gaps', async () => {
  const person = await addMember('Cash payer', { chapter: north, renews_on: await dayFromNow(5) });
  const cash = { member: person.id, years: 1, amount: 8000, method: 'cash' };
  assert.equal((await admin.post('/admin/payments/renewals', { ...cash, method: 'online' })).status, 422);
  assert.equal((await admin.post('/admin/payments/renewals', cash)).status, 201);
  const numbers = (await sql`select invoice_no from payments where status = 'paid' order by invoice_no`).map(row => Number(row.invoice_no.slice(-4)));
  assert.deepEqual(numbers, numbers.map((_, index) => index + 1));
  const { body: list } = await admin.get('/admin/payments?show=paid');
  assert.equal(list.rows.length, numbers.length);
  const sheet = await admin.get(`/admin/payments/download?from=${await dayFromNow(-1)}&to=${await dayFromNow(0)}`);
  assert.match(sheet.headers.get('content-disposition'), /payments-.*\.xlsx/);
});

test('a received payment cannot be cancelled', async () => {
  const [{ id }] = await sql`select id from payments where status = 'paid' and kind = 'renewal' limit 1`;
  assert.equal((await admin.post(`/admin/payments/${id}/cancel`)).status, 422);
});

test('a paid event takes a payment, and a full one takes nobody', async () => {
  const event = { title: 'Workshop', place: 'Test Hall', held_on: await dayFromNow(9), start_time: '10:00', seats: 1, price: 1000, learning_hours: 2 };
  assert.equal((await admin.post('/admin/events', event)).status, 201);
  const [{ id }] = await sql`select id from events`;
  const [first, second] = await Promise.all([member.post(`/events/${id}/booking`), other.post(`/events/${id}/booking`)]);
  assert.deepEqual([first.status, second.status].sort(), [201, 422], 'two people cannot take the last place');
  const winner = first.status === 201 ? member : other;
  const [booking] = await sql`select id from bookings`;
  const payment = await paymentOf('booking_id', booking.id);
  assert.equal(Number(payment.total), 1180);
  await winner.post(`/payments/${payment.id}/pretend`, {});
  assert.match((await winner.delete(`/events/${id}/booking`)).body.error, /already paid/);
  assert.match((await admin.post(`/admin/events/${id}/cancel`)).body.message, /1 person has already paid/);
});
