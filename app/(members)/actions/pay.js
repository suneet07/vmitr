'use server';

import { revalidatePath } from 'next/cache';
import { currentMember, requireAdmin, requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, date, id, isId, Problem, text, whole } from '@/lib/app/forms';
import { paymentMethods, plural } from '@/lib/app/format';
import { paymentFor, renewalPrice, settle, testPay, withTax } from '@/lib/app/money';
import { checkoutIsReal, collect, createOrder, online, publicId } from '@/lib/app/razorpay';

const due = async (paymentId, code) => {
  const payment = isId(paymentId) ? await paymentFor(paymentId, await currentMember(), code) : null;
  return payment?.status === 'due' ? payment : null;
};

/* Opens a Razorpay order for the payment window in the browser */
export async function startPayment(paymentId, code) {
  const payment = await due(paymentId, code);
  if (!payment || !online) return { error: 'This payment is not open any more. Please reload the page.' };
  try {
    let order = payment.order_id;
    if (!order) {
      order = (await createOrder(payment)).id;
      await sql`update payments set order_id = ${order} where id = ${payment.id}`;
    }
    const [who] = payment.application_id ? await sql`select name, email, phone as contact from applications where id = ${payment.application_id}` : await sql`select name, email, phone as contact from members where id = ${payment.member_id}`;
    return { key: publicId, order_id: order, description: payment.label, prefill: { ...who } };
  } catch (error) {
    console.error(error);
    return { error: 'The payment page could not be opened. Please try again in a minute.' };
  }
}

export async function finishPayment(paymentId, code, reply) {
  const payment = await due(paymentId, code);
  if (!payment) return {}; /* already reported by Razorpay itself */
  if (!online || reply?.razorpay_order_id !== payment.order_id || !checkoutIsReal(payment.order_id, reply.razorpay_payment_id, reply.razorpay_signature)) return { error: 'This payment could not be confirmed. If money left your account, please contact Vmitr before trying again.' };
  try {
    if (!(await collect(reply.razorpay_payment_id, payment))) return { error: 'Your bank has not finished yet. This page will show the payment once it arrives.' };
    await settle(payment.id, { method: 'online', reference: reply.razorpay_payment_id });
  } catch (error) {
    console.error(error);
    return { error: 'We could not check the payment yet. Please reload this page in a minute.' };
  }
  revalidatePath('/', 'layout');
  return {};
}

/* For trying things out: finishes a payment without any money. Refused unless test mode is on. */
export async function pretendPayment(paymentId, code) {
  const payment = testPay ? await due(paymentId, code) : null;
  if (!payment) return { error: 'This payment is not open any more. Please reload the page.' };
  await settle(payment.id, { method: 'test', reference: 'No money moved' });
  revalidatePath('/', 'layout');
  return {};
}

export const askRenewal = action(async form => {
  const me = await requireChapterMember();
  const years = whole(form, 'years', 'the number of years', 1, 3);
  const price = await renewalPrice(me, years);
  if (!price) throw new Problem('The price for this is not set yet. Please ask Vmitr.');
  await sql.begin(async db => {
    await db`update payments set status = 'cancelled' where member_id = ${me.id} and kind = 'renewal' and status = 'due'`;
    await db`insert into payments ${db({ kind: 'renewal', member_id: me.id, chapter_id: me.chapter_id, years, label: `Membership renewal, ${plural(years, 'year')}${price.late ? ', with late fee' : ''}`, ...(await withTax(price.amount)) })}`;
  });
  revalidatePath('/dashboard/membership');
  return { done: 'Ready to pay.' };
});

/* An admin records money that arrived outside the website */
export const recordPayment = action(async form => {
  const me = await requireAdmin();
  const { online: _, test: __, ...offline } = paymentMethods;
  await settle(id(form, 'id', 'the payment'), {
    method: choice(form, 'method', 'how it was paid', Object.keys(offline)),
    reference: text(form, 'reference', 'the reference', { max: 100, optional: true }),
    paidOn: date(form, 'paid_on', 'the payment', { past: true }), me,
  });
  revalidatePath('/dashboard', 'layout');
  return { done: 'Recorded.' };
});

/* An admin records a renewal for a member who paid in person */
export const adminRenewal = action(async form => {
  const me = await requireAdmin();
  const years = whole(form, 'years', 'the number of years', 1, 3);
  const amount = whole(form, 'amount', 'the amount before GST', 0, 1e7);
  const [member] = await sql`select id, chapter_id from members where id = ${id(form, 'member', 'the member')} and status <> 'left'`;
  if (!member) throw new Problem('That member was not found.');
  const { online: _, test: __, ...offline } = paymentMethods;
  const method = choice(form, 'method', 'how it was paid', Object.keys(offline));
  const reference = text(form, 'reference', 'the reference', { max: 100, optional: true });
  const [payment] = await sql.begin(async db => {
    await db`update payments set status = 'cancelled' where member_id = ${member.id} and kind = 'renewal' and status = 'due'`;
    return db`insert into payments ${db({ kind: 'renewal', member_id: member.id, chapter_id: member.chapter_id, years, label: `Membership renewal, ${plural(years, 'year')}`, ...(await withTax(amount)) })} returning id`;
  });
  await settle(payment.id, { method, reference, me });
  revalidatePath('/dashboard', 'layout');
  return { done: 'Renewed.' };
});

export const cancelPayment = action(async form => {
  await requireAdmin();
  const [gone] = await sql`update payments set status = 'cancelled' where id = ${id(form, 'id', 'the payment')} and status = 'due' and kind <> 'joining' returning id`;
  if (!gone) throw new Problem('Only an open renewal or event payment can be cancelled. For a joining fee, decline the application.');
  revalidatePath('/dashboard', 'layout');
  return { done: 'Cancelled.' };
});
