import { paymentMethods } from '../../../../shared/format.js';
import { choice, date, id, text, whole } from '../../utils/checks.js';

/* Money that arrived outside the website */
const { online: _, test: __, ...offline } = paymentMethods;
export const received = body => ({
  method: choice(body, 'method', 'how it was paid', Object.keys(offline)),
  reference: text(body, 'reference', 'the reference', { max: 100, optional: true }),
});

export const code = body => ({ code: String(body.code ?? '') });

/* What Razorpay's payment window hands back to the browser */
export const checkout = body => ({
  ...code(body),
  order: String(body.razorpay_order_id ?? ''),
  payment: String(body.razorpay_payment_id ?? ''),
  signature: String(body.razorpay_signature ?? ''),
});

export const renewal = body => ({ years: whole(body, 'years', 'the number of years', 1, 3) });

export const record = body => ({ ...received(body), paidOn: date(body, 'paid_on', 'the payment', { past: true }) });

export const adminRenewal = body => ({
  member: id(body, 'member', 'the member'),
  years: whole(body, 'years', 'the number of years', 1, 3),
  amount: whole(body, 'amount', 'the amount before GST', 0, 1e7),
  ...received(body),
});
