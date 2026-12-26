/* Supabase's Vercel integration adds its own "supa" note to the database address, which Postgres does not understand */
export function cleanAddress(value) {
  if (!value) return value;
  const url = new URL(value);
  url.searchParams.delete('supa');
  url.searchParams.delete('pgbouncer');
  return url.href;
}
