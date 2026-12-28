import { timingSafeEqual } from 'node:crypto';

/* Compares two secrets without giving away, by how long it takes, how much of the guess was right */
export function sameSecret(expected, given) {
  const [a, b] = [Buffer.from(expected ?? ''), Buffer.from(given ?? '')];
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}
