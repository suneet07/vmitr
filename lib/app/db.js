import 'server-only';
import postgres from 'postgres';
import { cleanAddress } from './address.mjs';

const url = cleanAddress(process.env.POSTGRES_URL);

/* False until the database is connected. The public website works without it. */
export const connected = Boolean(url && process.env.NEXT_PUBLIC_SUPABASE_URL);

/* prepare is off because Supabase's pooler does not keep prepared statements. Dates stay plain text (2026-12-26),
   so they never shift between time zones. */
const open = () => postgres(url, {
  max: 5,
  idle_timeout: 20,
  prepare: false,
  types: {
    date: { to: 1082, from: [1082], serialize: value => value, parse: value => value },
    bigint: { to: 20, from: [20], serialize: String, parse: Number },
  },
});

/* Kept between reloads in development, so connections do not pile up */
export const sql = connected ? (globalThis.vmitrDb ??= open()) : null;
