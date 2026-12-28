import { sql } from '../../config/database.js';

/* The rules an admin sets for all of Vmitr. The table has one row. */
export const get = async () => (await sql`select * from settings`)[0];

export const update = values => sql`update settings set ${sql(values)}`;

/* Lists such as the score's points are kept as JSON */
export const updateJson = (column, value) => sql`update settings set ${sql(column)} = ${sql.json(value)}`;
