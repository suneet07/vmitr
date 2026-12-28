import * as model from './activity.model.js';

const size = 100;

/* Notes an important change, for the "Who changed what" page. Pass `db` to save it in the same transaction as the change. */
export const record = (member, what, chapterId = null, db) => model.insert(member?.id ?? null, what, chapterId, db);

export async function page(number) {
  const rows = await model.list(size + 1, (number - 1) * size);
  return { page: number, more: rows.length > size, rows: rows.slice(0, size) };
}
