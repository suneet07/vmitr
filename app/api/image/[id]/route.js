import { currentMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { isId } from '@/lib/app/forms';

/* Members' photos and logos, for signed-in members only. A new picture gets a new address, so browsers may keep it. */
export async function GET(request, { params }) {
  const { id } = await params;
  if (!isId(id) || !(await currentMember())) return new Response(null, { status: 404 });
  const [image] = await sql`select type, data from images where id = ${id}`;
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.data, { headers: { 'Content-Type': image.type, 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
}
