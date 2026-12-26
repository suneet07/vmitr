import { relay } from '@/lib/app/api';

/* Razorpay reports each received payment here. The backend checks the signature. */
export const POST = request => relay(request, '/razorpay', ['content-type', 'x-razorpay-signature']);
