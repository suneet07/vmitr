import { NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as model from './library.model.js';

export const forMember = me => model.forMember(me);

export async function file(me, id) {
  const found = await model.findFile(id, me);
  if (!found) throw new NotFound();
  return found;
}

/* `chapter` is empty for the papers of all of Vmitr */
export const list = chapter => model.addedFor(chapter?.id ?? null);

export async function add(me, chapter, values) {
  await model.insert({ ...values, chapter_id: chapter?.id ?? null, added_by: me.id });
  await record(me, `Added “${values.title}” to the library`, chapter?.id);
}

export async function remove(me, chapter, id) {
  const gone = await model.remove(id, chapter?.id ?? null);
  if (gone) await record(me, `Removed “${gone.title}” from the library`, chapter?.id);
}
