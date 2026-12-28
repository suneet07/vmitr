import { at, forward } from '@/lib/app/api';

/* Members' photos and logos. The backend decides who may see each one. */
export async function GET(request, { params }) {
  const known = request.headers.get('if-none-match');
  return forward(at`/images/${(await params).id}`, known ? { 'If-None-Match': known } : {});
}
