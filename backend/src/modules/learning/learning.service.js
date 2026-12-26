import { Invalid } from '../../utils/errors.js';
import * as model from './learning.model.js';

export async function overview(me) {
  const [rows, half] = await Promise.all([model.list(me.id), model.hoursInHalfYear(me.id)]);
  return { rows, half };
}

export const create = (me, values) => model.insert({ ...values, chapter_id: me.chapter_id, member_id: me.id });

export async function remove(me, id) {
  if (!(await model.remove(id, me.id))) {
    throw new Invalid('This entry was closed with a weekly meeting, or was added by Vmitr.');
  }
}
