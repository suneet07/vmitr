import postgres from 'postgres';
import { env } from './env.js';

if (!env.databaseUrl) throw new Error('POSTGRES_URL is not set. See backend/.env.example.');

/* prepare is off because Supabase's pooler does not keep prepared statements. Dates stay plain text (2026-12-26),
   so they never shift between time zones.
   The pooler can lose the answers when several queries are sent on one connection at once, so each waits for the one before it.
   A query without an answer after 20 seconds becomes an error, so a page never hangs. */
export const sql = postgres(env.databaseUrl, {
  max: 5,
  idle_timeout: 20,
  prepare: false,
  max_pipeline: 1,
  query_timeout: 20,
  types: {
    date: { to: 1082, from: [1082], serialize: value => value, parse: value => value },
    bigint: { to: 20, from: [20], serialize: String, parse: Number },
  },
});

/* Runs several queries as one: either all of them are saved, or none */
export const transaction = work => sql.begin(work);
