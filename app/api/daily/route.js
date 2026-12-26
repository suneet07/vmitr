import { timingSafeEqual } from 'node:crypto';
import { runDaily } from '@/lib/app/daily';
import { connected } from '@/lib/app/db';

export const maxDuration = 300;

/* Vercel calls this every morning (see vercel.json) and proves it with CRON_SECRET */
export async function GET(request) {
  const wanted = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  if (!process.env.CRON_SECRET || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return new Response(null, { status: 401 });
  return Response.json({ written: connected ? await runDaily() : 0 });
}
