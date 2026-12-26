/* Settings for the tests. Import this before anything from src, because src/config/env.js reads them once.
   Real keys on this computer are removed first, so a test can never send an email, take money or touch the real database. */
import postgres from 'postgres';

for (const name of Object.keys(process.env)) {
  if (/^(POSTGRES|SUPABASE|NEXT_PUBLIC|RESEND|RAZORPAY|ANTHROPIC|PAYMENT|VERCEL)/.test(name)) delete process.env[name];
}

const server = process.env.TEST_POSTGRES_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/postgres';
const testDatabase = new URL(server);
testDatabase.pathname = '/vmitr_test';

/* Every test file starts with an empty database of its own */
const admin = postgres(server, { max: 1, onnotice: () => {} });
await admin`drop database if exists vmitr_test with (force)`;
await admin`create database vmitr_test`;
await admin.end();

Object.assign(process.env, {
  POSTGRES_URL: testDatabase.href,
  SUPABASE_PUBLISHABLE_KEY: 'public-test-key',
  SUPABASE_SECRET_KEY: 'secret-test-key',
  SITE_URL: 'http://website.test',
  SETUP_CODE: 'setup-code-for-tests',
  CRON_SECRET: 'cron-secret-for-tests',
});
