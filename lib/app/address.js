import 'server-only';

const { SITE_URL, VERCEL_ENV, VERCEL_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;
const onVercel = VERCEL_ENV === 'production' ? VERCEL_PROJECT_PRODUCTION_URL : VERCEL_URL;

/* This website's own address, for links that people copy and share */
export const siteUrl = (SITE_URL || (onVercel ? `https://${onVercel}` : 'http://localhost:3000')).replace(/\/$/, '');
