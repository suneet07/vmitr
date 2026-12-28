import { Invalid, NotFound } from '../../utils/errors.js';
import { colleague } from '../members/members.service.js';
import * as model from './one-to-ones.model.js';

const locked = 'This entry was closed with a weekly meeting, so it can no longer be changed.';

export const list = me => model.list(me.id);

export async function find(me, id) {
  const entry = await model.findOpen(id, me.id);
  if (!entry) throw new NotFound();
  return entry;
}

const valuesOf = (me, other, { they_invited, met_on, place, notes }) =>
  ({ other_id: other.id, invited_by: they_invited ? other.id : me.id, met_on, place, notes });

const alreadyThere = other => error => {
  throw error.code === '23505' ? new Invalid(`A one-to-one with ${other.name} on that day is already recorded. You both get credit for it.`) : error;
};

export async function create(me, data) {
  const other = await colleague(me, data.other);
  await model.insert({ ...valuesOf(me, other, data), chapter_id: me.chapter_id, member_id: me.id }).catch(alreadyThere(other));
}

export async function update(me, id, data) {
  const other = await colleague(me, data.other);
  const saved = await model.update(id, me.id, valuesOf(me, other, data)).catch(alreadyThere(other));
  if (!saved) throw new Invalid(locked);
}

export async function remove(me, id) {
  if (!(await model.remove(id, me.id))) throw new Invalid(locked);
}
