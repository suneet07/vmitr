import { sql } from '@/lib/app/db';
import { settle } from '@/lib/app/money';
import { hookIsReal } from '@/lib/app/razorpay';

/* Razorpay reports each received payment here, in case the payer closed the page too early.
   In Razorpay, add this address as a webhook for the event payment.captured. */
export async function POST(request) {
  const body = await request.text();
  if (!sql || !hookIsReal(body, request.headers.get('x-razorpay-signature'))) return new Response(null, { status: 400 });
  const { event, payload } = JSON.parse(body);
  if (event === 'payment.captured') {
    const { id, order_id: order, amount } = payload.payment.entity;
    const [payment] = await sql`select id from payments where order_id = ${order} and (total * 100)::bigint = ${amount}`;
    if (payment) await settle(payment.id, { method: 'online', reference: id });
  }
  return new Response('ok');
}
