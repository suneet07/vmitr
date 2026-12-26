import { cleanAddress } from './address.js';

/* Every setting the backend reads, in one place. .env.example explains each one. */
const { env: from } = process;

export const env = {
  port: Number(from.PORT || 4000),
  databaseUrl: cleanAddress(from.POSTGRES_URL),
  siteUrl: (from.SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  setupCode: from.SETUP_CODE ?? '',
  cronSecret: from.CRON_SECRET ?? '',
  supabase: {
    url: from.SUPABASE_URL || from.NEXT_PUBLIC_SUPABASE_URL,
    publicKey: from.SUPABASE_PUBLISHABLE_KEY || from.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || from.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    secretKey: from.SUPABASE_SECRET_KEY || from.SUPABASE_SERVICE_ROLE_KEY,
  },
  mail: { key: from.RESEND_API_KEY, from: from.MAIL_FROM },
  razorpay: { key: from.RAZORPAY_KEY_ID, secret: from.RAZORPAY_KEY_SECRET, webhookSecret: from.RAZORPAY_WEBHOOK_SECRET },
  /* Lets anyone finish a payment without money, for trying things out. It can never be on for the live site. */
  pretendPayments: from.PAYMENT_TEST_MODE === '1' && from.VERCEL_ENV !== 'production',
  anthropicKey: from.ANTHROPIC_API_KEY,
};

/* Without a sending service every email is still written to the log, so everything can be tried out */
export const mailReady = Boolean(env.mail.key && env.mail.from);
export const onlinePayments = Boolean(env.razorpay.key && env.razorpay.secret);
export const helperReady = Boolean(env.anthropicKey);
