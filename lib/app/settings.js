import 'server-only';
import { cache } from 'react';
import { sql } from './db';

/* The rules an admin sets for all of Vmitr */
export const settings = cache(async () => (await sql`select * from settings`)[0]);
