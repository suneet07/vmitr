import 'server-only';
import { sql } from './db';
import { Problem } from './forms';
import { addDays, day, money, rupees, today } from './format';
import { tell } from './mail';
import { passwordLink, record } from './people';
import { settings } from './settings';

/* Lets anyone finish a payment without money, for trying things out. It can never be on for the live site. */
export const testPay = process.env.PAYMENT_TEST_MODE === '1' && process.env.VERCEL_ENV !== 'production';

/* The newest price that has started, the chapter's own before the general one. Null means no price is set. */
export async function feeFor(chapterId, kind, years = 1) {
  const [fee] = await sql`
    select amount from fees where kind = ${kind} and years = ${years} and starts_on <= india_today() and (chapter_id = ${chapterId} or chapter_id is null)
    order by chapter_id is null, starts_on desc, created_at desc limit 1`;
  return fee?.amount ?? null;
}

/* The lengths of membership that have a price, for a form */
export async function feeChoices(chapterId, kind) {
  const all = await Promise.all([1, 2, 3].map(async years => ({ years, amount: await feeFor(chapterId, kind, years) })));
  return all.filter(item => item.amount !== null);
}

/* GST is added only once an admin has entered both a GSTIN and a rate */
export async function withTax(amount) {
  const { gstin, gst_percent } = await settings();
  const percent = gstin && gst_percent ? Number(gst_percent) : 0;
  const gst = Math.round(amount * percent) / 100;
  return { amount, gst_percent: percent, gst, total: amount + gst };
}

export const priceText = async amount => {
  const price = await withTax(amount);
  return price.gst ? `${rupees(amount)} plus ${price.gst_percent}% GST, ${money(price.total)} in all` : rupees(amount);
};

const addYears = (date, years) => {
  const next = `${Number(date.slice(0, 4)) + years}${date.slice(4)}`;
  return next.endsWith('-02-29') ? `${next.slice(0, 5)}02-28` : next;
};

/* A late renewal continues from the old date; after a year away it starts again today */
export const renewedUntil = (renewsOn, years) => addYears(renewsOn && renewsOn > addDays(today(), -365) ? renewsOn : today(), years);

/* The renewal price for a member today, with the late fee when it applies. Null when no price is set. */
export async function renewalPrice(member, years) {
  const fee = await feeFor(member.chapter_id, 'renewal', years);
  if (fee === null) return null;
  const { late_days } = await settings();
  const late = member.renews_on && today() > addDays(member.renews_on, late_days) ? await feeFor(member.chapter_id, 'late') : null;
  return { amount: fee + (late ?? 0), late: late ?? 0 };
}

export const seatTaken = async (db, chapterId, categoryId) => (await db`select from members where chapter_id = ${chapterId} and category_id = ${categoryId} and status <> 'left' and not category_exception limit 1`).length > 0;

/* Turns an approved application into a member. Runs inside the payment's transaction. */
export async function join(db, applicationId, years) {
  const [who] = await db`select a.*, c.name as chapter from applications a join chapters c on c.id = a.chapter_id where a.id = ${applicationId} for update of a`;
  if (who.status === 'joined') return null;
  /* Money that has arrived is never refused, so a clash is left for an admin to sort out */
  if ((await db`select from members where email = ${who.email}`).length) {
    await record(null, `${who.name} paid, but their email address already belongs to a member. Please add them by hand.`, who.chapter_id, db);
    return null;
  }
  const [member] = await db`insert into members ${db({
    name: who.name, company: who.company, email: who.email, phone: who.phone, gstin: who.gstin, about: who.about, chapter_id: who.chapter_id, category_id: who.category_id,
    category_exception: await seatTaken(db, who.chapter_id, who.category_id), renews_on: years ? addYears(today(), years) : null, consent_at: who.consent_at,
  })} returning *`;
  await db`update applications set status = 'joined', member_id = ${member.id} where id = ${who.id}`;
  await db`update visitors set status = 'joined' where chapter_id = ${who.chapter_id} and phone = ${who.phone} and status = 'attended'`;
  await record(null, `${who.name} joined ${who.chapter}`, who.chapter_id, db);
  return member;
}

export async function welcome(member) {
  if (!member) return;
  await tell('invitation', member.email, { name: member.name }, { href: await passwordLink(member.id, 24 * 7) });
}

/* 1 April starts a new financial year, and invoice numbers start again */
const financialYear = date => {
  const start = Number(date.slice(0, 4)) - (date.slice(5, 7) < '04' ? 1 : 0);
  return `${String(start).slice(2)}-${String(start + 1).slice(2)}`;
};

/* Marks a payment as received: gives it a number, keeps a copy of who paid whom, and does what was paid for.
   Safe to call twice for the same payment, because the browser and Razorpay both report it. */
export async function settle(paymentId, { method, reference = '', paidOn = today(), me = null }) {
  const rules = await settings();
  const result = await sql.begin(async db => {
    const [payment] = await db`select * from payments where id = ${paymentId} for update`;
    if (!payment) throw new Problem('That payment was not found.');
    if (payment.status === 'paid') return null;
    const [buyer] = payment.application_id
      ? await db`select name, company, email, gstin from applications where id = ${payment.application_id}`
      : await db`select name, company, email, gstin from members where id = ${payment.member_id}`;
    const year = financialYear(paidOn);
    const [{ last }] = await db`insert into invoice_numbers (year, last) values (${year}, 1) on conflict (year) do update set last = invoice_numbers.last + 1 returning last`;
    /* Same state: half central, half state tax. Another state: one integrated tax. The first two digits of a GSTIN are the state. */
    const away = buyer.gstin && rules.gstin && buyer.gstin.slice(0, 2) !== rules.gstin.slice(0, 2);
    const half = Math.floor(payment.gst * 50) / 100;
    const invoice = {
      seller: { name: rules.legal_name, address: rules.address, gstin: rules.gstin, sac: rules.sac },
      buyer: { name: buyer.name, company: buyer.company, gstin: buyer.gstin, email: buyer.email },
      tax: Number(payment.gst) ? (away ? [['IGST', Number(payment.gst_percent), Number(payment.gst)]] : [['CGST', payment.gst_percent / 2, half], ['SGST', payment.gst_percent / 2, Math.round((payment.gst - half) * 100) / 100]]) : [],
    };
    const [paid] = await db`update payments set ${db({ status: 'paid', method, reference, paid_on: paidOn, invoice_no: `${rules.invoice_prefix}/${year}/${String(last).padStart(4, '0')}`, invoice: db.json(invoice) })} where id = ${paymentId} returning *`;
    let member = null;
    if (paid.kind === 'joining') member = await join(db, paid.application_id, paid.years);
    if (paid.kind === 'renewal') {
      const [now] = await db`select renews_on from members where id = ${paid.member_id} for update`;
      await db`update members set renews_on = ${renewedUntil(now.renews_on, paid.years)} where id = ${paid.member_id}`;
    }
    if (member) await db`update payments set member_id = ${member.id} where id = ${paymentId}`;
    await record(me, `Received ${money(paid.total)} from ${buyer.name}: ${paid.label} (${paid.invoice_no})`, paid.chapter_id, db);
    return { paid, buyer, member };
  });
  if (!result) return;
  const { paid, buyer, member } = result;
  const [code] = paid.application_id ? await sql`select track_code from applications where id = ${paid.application_id}` : [];
  await tell('paid', buyer.email, { name: buyer.name, amount: money(paid.total), label: paid.label, invoice: paid.invoice_no }, { href: `/invoice/${paid.id}${code ? `?code=${code.track_code}` : ''}` });
  await welcome(member);
}

/* A payment this person may see: their own, their application's (with its private code), or any for an admin */
export async function paymentFor(paymentId, me, code) {
  const [payment] = await sql`select p.*, a.track_code from payments p left join applications a on a.id = p.application_id where p.id = ${paymentId}`;
  if (!payment) return null;
  if (payment.track_code && payment.track_code === code) return payment;
  return me && (me.is_admin || payment.member_id === me.id) ? payment : null;
}

export const paymentLine = payment => `${payment.label}${payment.paid_on ? `, ${day(payment.paid_on)}` : ''}`;
