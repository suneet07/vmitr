/* Brings the database up to date: runs each file in backend/db/migrations once, in order.
   It only runs for the live site, or with --now (`npm run migrate`), so a preview never changes the live database. */
import { readdir, readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { cleanAddress } from '../src/config/address.js';

const url = cleanAddress(process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL);
const wanted = process.env.VERCEL_ENV === 'production' || process.argv.includes('--now');

if (!url || !wanted) {
  console.log('Database: no migration needed for this build');
} else {
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  const folder = new URL('../db/migrations/', import.meta.url);
  try {
    await sql.begin(async tx => {
      await tx`select pg_advisory_xact_lock(7261)`;
      await tx`create table if not exists migrations (name text primary key, ran_at timestamptz not null default now())`;
      await tx`alter table migrations enable row level security`;
      const done = new Set((await tx`select name from migrations`).map(row => row.name));
      for (const name of (await readdir(folder)).filter(file => file.endsWith('.sql')).sort()) {
        if (done.has(name)) continue;
        await tx.unsafe(await readFile(new URL(name, folder), 'utf8'));
        await tx`insert into migrations (name) values (${name})`;
        console.log(`Database: ran ${name}`);
      }
    });
  } finally {
    await sql.end();
  }
}
