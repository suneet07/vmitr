import { currentMember } from '@/lib/app/auth';
import { connected, sql } from '@/lib/app/db';
import { isId } from '@/lib/app/forms';

/* Members' photos and logos, for signed-in members, or for everyone when the member made their contact card public.
   The browser asks each time, so a shared device shows no photos after signing out. It is told "unchanged" instead of loading them again. */
export async function GET(request, { params }) {
  const { id } = await params;
  const [image] = connected && isId(id) ? await sql`select i.type, i.data, m.card_public and m.status = 'active' as open from images i join members m on m.id = i.member_id where i.id = ${id}` : [];
  if (!image || !(image.open || await currentMember())) return new Response(null, { status: 404 });
  const keep = { 'Cache-Control': 'private, no-cache', ETag: `"${id}"` };
  if (request.headers.get('if-none-match')?.includes(id)) return new Response(null, { status: 304, headers: keep });
  return new Response(image.data, { headers: { ...keep, 'Content-Type': image.type, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
}
