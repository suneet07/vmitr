import { cookies } from 'next/headers';

/* Where the installed app opens: the dashboard for someone who has signed in on this device, the website for everyone else.
   The dashboard itself checks the sign-in. */
export async function GET() {
  const known = (await cookies()).getAll().some(({ name }) => /^sb-.*-auth-token/.test(name));
  return new Response(null, { status: 307, headers: { Location: known ? '/dashboard' : '/', 'Cache-Control': 'no-store' } });
}
