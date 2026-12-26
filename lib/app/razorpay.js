import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: secret, RAZORPAY_WEBHOOK_SECRET: hookSecret } = process.env;
export const online = Boolean(key && secret);
export const publicId = key;

async function ask(path, body) {
  const reply = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!reply.ok) throw new Error(`Razorpay ${path}: ${reply.status} ${await reply.text()}`);
  return reply.json();
}

const paise = payment => Math.round(payment.total * 100);
export const createOrder = payment => ask('orders', { amount: paise(payment), currency: 'INR', receipt: payment.id });

const signed = (text, signature, by) => {
  const right = createHmac('sha256', by).update(text).digest();
  const given = Buffer.from(String(signature ?? ''), 'hex');
  return given.length === right.length && timingSafeEqual(given, right);
};
export const checkoutIsReal = (orderId, paymentId, signature) => signed(`${orderId}|${paymentId}`, signature, secret);
export const hookIsReal = (body, signature) => Boolean(hookSecret) && signed(body, signature, hookSecret);

/* A signed payment may only be reserved so far. This collects it, and is true once the full amount has arrived. */
export async function collect(razorpayId, payment) {
  let found = await ask(`payments/${encodeURIComponent(razorpayId)}`);
  if (found.order_id !== payment.order_id || found.amount !== paise(payment)) return false;
  if (found.status === 'authorized') found = await ask(`payments/${encodeURIComponent(razorpayId)}/capture`, { amount: found.amount, currency: 'INR' });
  return found.status === 'captured';
}
