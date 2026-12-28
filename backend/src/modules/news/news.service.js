import { record } from '../activity/activity.service.js';
import * as model from './news.model.js';

export const forMember = me => model.forMember(me);

/* `chapterId` is null for news to all of Vmitr */
export const list = chapterId => model.writtenFor(chapterId);

export async function create(me, chapterId, values) {
  await model.insert({ ...values, chapter_id: chapterId });
  await record(me, `Published the news “${values.title}”`, chapterId);
}

export async function update(me, chapterId, id, values) {
  await model.update(id, chapterId, values);
  await record(me, `Changed the news “${values.title}”`, chapterId);
}

export const remove = (chapterId, id) => model.remove(id, chapterId);
