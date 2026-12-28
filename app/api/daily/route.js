import { relay } from '@/lib/app/api';

export const maxDuration = 300;

/* Vercel calls this every morning (see vercel.json) with CRON_SECRET, which the backend checks */
export const GET = request => relay(request, '/daily', ['authorization']);
