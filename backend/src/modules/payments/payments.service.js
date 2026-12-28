import { day, paymentMethods, plural, today } from '../../../../shared/format.js';
import { roleIn } from '../../../../shared/roles.js';
import { transaction } from '../../config/database.js';
import { env, onlinePayments } from '../../config/env.js';
import { isDate } from '../../utils/checks.js';
import { readPeriod } from '../../utils/dates.js';
import { AppError, Invalid, NotFound } from '../../utils/errors.js';
import * as chapters from '../chapters/chapters.model.js';
import * as fees from '../fees/fees.service.js';
import * as members from '../members/members.model.js';
import * as renewals from '../renewals/renewals.service.js';
import * as model from './payments.model.js';
import * as razorpay from './razorpay.js';
import { settle } from './settle.service.js';

/* The website shows "Pay", "Pretend to pay", or neither */
const ways = { online: onlinePayments, test: env.pretendPayments };

/* For the person who pays */

/* A payment this person may see: their own, their application's (with its private code), or any for an admin */
async function visible(id, me, code) {
  const payment = await model.findWithCode(id);
  if (!payment) return null;
  if (payment.track_code && payment.track_code === code) return payment;
  return me && (me.is_admin || payment.member_id === me.id) ? payment : null;
}

async function due(id, me, code) {
  const payment = await visible(id, me, code);
  return payment?.status === 'due' ? payment : null;
}

/* The treasurer's side: invoices of the chapters whose money they look after */
async function inMyBooks(id, me) {
  const payment = me && await model.findWithCode(id);
  const chapter = payment?.chapter_id && await chapters.find(payment.chapter_id);
  return chapter && roleIn(me, chapter, 'money') ? payment : null;
}

export async function invoice(id, me, code) {
  const payment = await visible(id, me, code) ?? await inMyBooks(id, me);
  if (payment?.status !== 'paid') throw new NotFound();
  const { track_code: _, ...rest } = payment;
  return rest;
}

const closed = () => new Invalid('This payment is not open any more. Please reload the page.');

/* Something went wrong between us and Razorpay: the details go to the log, and the person gets words that help */
const orSay = message => error => {
  if (error instanceof AppError) throw error;
  console.error('Payment:', error);
  throw new Invalid(message);
};

/* Opens a Razorpay order for the payment window in the browser */
export async function openOrder(id, me, code) {
  const payment = await due(id, me, code);
  if (!payment || !onlinePayments) throw closed();
  const open = async () => {
    let order = payment.order_id;
    if (!order) {
      order = (await razorpay.createOrder(payment)).id;
      await model.update(id, { order_id: order });
    }
    const { name, email, phone } = await model.buyerOf(payment);
    return { key: env.razorpay.key, order_id: order, description: payment.label, prefill: { name, email, contact: phone } };
  };
  return open().catch(orSay('The payment page could not be opened. Please try again in a minute.'));
}

/* The browser says the payment went through. The signature proves it came from Razorpay, and Razorpay is asked as well. */
export async function confirm(id, me, { code, order, payment: razorpayId, signature }) {
  const payment = await due(id, me, code);
  if (!payment) return; /* already reported by Razorpay itself */
  const real = onlinePayments && payment.order_id && order === payment.order_id && razorpay.checkoutIsReal(order, razorpayId, signature);
  if (!real) {
    throw new Invalid('This payment could not be confirmed. If money left your account, please contact Vmitr before trying again.');
  }
  const finish = async () => {
    if (!(await razorpay.collect(razorpayId, payment))) {
      throw new Invalid('Your bank has not finished yet. This page will show the payment once it arrives.');
    }
    await settle(id, { method: 'online', reference: razorpayId });
  };
  await finish().catch(orSay('We could not check the payment yet. Please reload this page in a minute.'));
}

/* For trying things out: finishes a payment without any money. Refused unless test mode is on. */
export async function pretend(id, me, code) {
  if (!env.pretendPayments || !(await due(id, me, code))) throw closed();
  await settle(id, { method: 'test', reference: 'No money moved' });
}

/* Razorpay reports each received payment itself, in case the payer closed the page too early */
export async function webhook(body, signature) {
  if (!razorpay.webhookIsReal(body, signature)) throw new AppError(400, 'The signature is not right.');
  const { event, payload } = JSON.parse(body);
  if (event !== 'payment.captured') return;
  const { id, order_id: order, amount } = payload.payment.entity;
  const payment = await model.findByOrder(order, amount);
  if (payment) await settle(payment.id, { method: 'online', reference: id });
}

/* For a member's own membership */

export async function membership(me) {
  const [payments, obstacle, prices] = await Promise.all([
    model.ofMember(me.id), renewals.obstacle(me),
    Promise.all([1, 2, 3].map(async years => {
      const price = await fees.renewalPrice(me, years);
      return price && { years, ...price, text: await fees.priceText(price.amount), until: fees.renewedUntil(me.renews_on, years) };
    })),
  ]);
  return { payments, obstacle, prices: prices.filter(Boolean), ...ways };
}

/* A member has one open renewal at a time */
async function openRenewal(member, years, amount, label) {
  const price = await fees.withTax(amount);
  return transaction(async db => {
    await model.cancelRenewal(member.id, db);
    return model.insert({ kind: 'renewal', member_id: member.id, chapter_id: member.chapter_id, years, label, ...price }, db);
  });
}

async function usualRenewal(member, years) {
  const obstacle = await renewals.obstacle(member);
  if (obstacle) throw new Invalid(obstacle);
  const price = await fees.renewalPrice(member, years);
  if (!price) throw new Invalid('The price for this is not set yet. Please ask Vmitr.');
  return openRenewal(member, years, price.amount, `Membership renewal, ${plural(years, 'year')}${price.late ? ', with late fee' : ''}`);
}

export const askRenewal = (me, years) => usualRenewal(me, years);

/* For a treasurer, when a member of their chapter paid in person */
export async function renewAtUsualPrice(me, member, { years, method, reference }) {
  const payment = await usualRenewal(member, years);
  await settle(payment.id, { method, reference, me });
}

/* For Vmitr admins */

const rangeOf = ({ from, to }) => ({ from: isDate(from) ? from : readPeriod('half').from, to: isDate(to) ? to : today() });

export async function list(query) {
  const range = rangeOf(query);
  const paid = query.show === 'paid';
  const [rows, sum] = await Promise.all([paid ? model.received(range) : model.due(), model.sums(range)]);
  return { rows, sum, range, ...ways };
}

const taxOf = (row, name) => row.invoice.tax.find(([key]) => key === name)?.[2] ?? 0;
const columns = [
  ['Invoice', 'text'], ['Date', 'text'], ['Name', 'text'], ['Business', 'text'], ['GSTIN', 'text'], ['For', 'text'], ['Paid by', 'text'],
  ['Reference', 'text'], ['Before GST', 'number'], ['CGST', 'number'], ['SGST', 'number'], ['IGST', 'number'], ['Total', 'number'],
];

/* For the accountant: every received payment with its tax */
export async function sheet({ from, to }) {
  if (!isDate(from) || !isDate(to)) throw new NotFound();
  const rows = await model.forAccountant({ from, to });
  return {
    name: `payments-${from}-to-${to}`,
    columns,
    rows: rows.map(row => [
      row.invoice_no, day(row.paid_on), row.invoice.buyer.name, row.invoice.buyer.company, row.invoice.buyer.gstin, row.label,
      paymentMethods[row.method], row.reference, row.amount, taxOf(row, 'CGST'), taxOf(row, 'SGST'), taxOf(row, 'IGST'), row.total,
    ]),
  };
}

export const recordPayment = (me, id, values) => settle(id, { ...values, me });

/* A renewal for a member who paid in person */
export async function renew(me, { member: memberId, years, amount, method, reference }) {
  const member = await members.find(memberId);
  if (!member || member.status === 'left') throw new Invalid('That member was not found.');
  const payment = await openRenewal(member, years, amount, `Membership renewal, ${plural(years, 'year')}`);
  await settle(payment.id, { method, reference, me });
}

export async function cancel(id) {
  if (!(await model.cancel(id))) {
    throw new Invalid('Only an open renewal or event payment can be cancelled. For a joining fee, decline the application.');
  }
}
