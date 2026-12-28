import { money, today } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import { join, welcome } from '../applications/joining.service.js';
import { tell } from '../emails/emails.service.js';
import { renewedUntil } from '../fees/fees.service.js';
import * as members from '../members/members.model.js';
import * as settings from '../settings/settings.model.js';
import * as model from './payments.model.js';

/* 1 April starts a new financial year: 2026-12-26 is in 26-27 */
const financialYear = date => {
  const start = Number(date.slice(0, 4)) - (date.slice(5, 7) < '04' ? 1 : 0);
  return `${String(start).slice(2)}-${String(start + 1).slice(2)}`;
};

/* Same state: half central, half state tax. Another state: one integrated tax. The first two digits of a GSTIN are the state. */
function taxLines(payment, seller, buyer) {
  const gst = Number(payment.gst);
  if (!gst) return [];
  if (buyer.gstin && seller.gstin && buyer.gstin.slice(0, 2) !== seller.gstin.slice(0, 2)) {
    return [['IGST', Number(payment.gst_percent), gst]];
  }
  const half = Math.floor(gst * 50) / 100;
  return [['CGST', payment.gst_percent / 2, half], ['SGST', payment.gst_percent / 2, Math.round((gst - half) * 100) / 100]];
}

/* The invoice keeps its own copy of who paid whom, so later changes never alter it */
const invoiceOf = (payment, rules, buyer) => ({
  seller: { name: rules.legal_name, address: rules.address, gstin: rules.gstin, sac: rules.sac },
  buyer: { name: buyer.name, company: buyer.company, gstin: buyer.gstin, email: buyer.email },
  tax: taxLines(payment, rules, buyer),
});

/* Marks a payment as received: gives it an invoice number, and does what was paid for.
   Safe to call twice for the same payment, because the browser and Razorpay both report it. */
export async function settle(paymentId, { method, reference = '', paidOn = today(), me = null }) {
  const rules = await settings.get();
  const result = await transaction(async db => {
    const payment = await model.lock(paymentId, db);
    if (!payment) throw new Invalid('That payment was not found.');
    if (payment.status === 'paid') return null;
    const buyer = await model.buyerOf(payment, db);
    const year = financialYear(paidOn);
    const number = String(await model.nextInvoiceNumber(year, db)).padStart(4, '0');
    const paid = await model.update(paymentId, {
      status: 'paid', method, reference, paid_on: paidOn,
      invoice_no: `${rules.invoice_prefix}/${year}/${number}`, invoice: db.json(invoiceOf(payment, rules, buyer)),
    }, db);
    let member = null;
    if (paid.kind === 'joining') {
      member = await join(paid.application_id, paid.years, db);
      if (member) await model.update(paymentId, { member_id: member.id }, db);
    }
    if (paid.kind === 'renewal') {
      const { renews_on } = await members.lock(paid.member_id, db);
      await members.update(paid.member_id, { renews_on: renewedUntil(renews_on, paid.years) }, db);
    }
    await record(me, `Received ${money(paid.total)} from ${buyer.name}: ${paid.label} (${paid.invoice_no})`, paid.chapter_id, db);
    return { paid, buyer, member };
  });
  if (!result) return;

  const { paid, buyer, member } = result;
  const code = buyer.track_code ? `?code=${buyer.track_code}` : '';
  await tell('paid', buyer.email, { name: buyer.name, amount: money(paid.total), label: paid.label, invoice: paid.invoice_no },
    { href: `/invoice/${paid.id}${code}` });
  if (member) await welcome(member);
}
