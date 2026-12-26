import { NotFound } from '../../utils/errors.js';
import * as model from './images.model.js';

/* Members' photos and logos, for signed-in members, or for everyone when the member made their contact card public.
   The browser asks each time, so a shared device shows no photos after signing out. It is told "unchanged" instead of loading them again. */
export async function show(req, res) {
  const { id } = req.params;
  const image = await model.find(id);
  if (!image || !(image.open || req.member)) throw new NotFound();
  res.set({ 'Cache-Control': 'private, no-cache', ETag: `"${id}"` });
  if (req.get('if-none-match')?.includes(id)) return res.status(304).end();
  res.set({ 'Content-Type': image.type, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" });
  res.end(image.data);
}
