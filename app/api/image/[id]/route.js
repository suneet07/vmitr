import { currentMember } from '@/lib/app/auth';
import { connected, sql } from '@/lib/app/db';
import { isId } from '@/lib/app/forms';

/* Members' photos and logos, for signed-in members, or for everyone when the member made their contact card public.
   A new picture gets a new address, so browsers may keep it. */
export async function GET(request, { params }) {
  const { id } = await params;
  const [image] = connected && isId(id) ? await sql`select i.type, i.data, m.card_public and m.status = 'active' as open from images i join members m on m.id = i.member_id where i.id = ${id}` : [];
  if (!image || !(image.open || await currentMember())) return new Response(null, { status: 404 });
  return new Response(image.data, { headers: { 'Content-Type': image.type, 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
}
