/* Import this before api.js in a test that needs payments switched on */
import './environment.js';

Object.assign(process.env, {
  PAYMENT_TEST_MODE: '1',
  RAZORPAY_KEY_ID: 'rzp_test',
  RAZORPAY_KEY_SECRET: 'razorpay-secret',
  RAZORPAY_WEBHOOK_SECRET: 'webhook-secret',
});
