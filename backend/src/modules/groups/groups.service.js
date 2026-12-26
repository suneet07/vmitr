import { transaction } from '../../config/database.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { someone } from '../members/members.service.js';
import * as model from './groups.model.js';

const nameTaken = error => {
  throw error.code === '23505' ? new Invalid('A group with that name already exists.') : error;
};

async function find(me, id) {
  const group = await model.find(id, me.id);
  if (!group) throw new Invalid('That group was not found.');
  return group;
}

/* The owner manages a group. A Vmitr admin can too. */
async function managed(me, id) {
  const group = await find(me, id);
  if (!group.mine && !me.is_admin) throw new Invalid('Only the owner of the group can do that.');
  return group;
}

export const list = me => model.list(me.id);

/* Only the people in a group, and Vmitr admins, can read it */
export async function show(me, id) {
  const group = await model.find(id, me.id);
  if (!group || !(group.state === 'in' || me.is_admin)) throw new NotFound();
  const [posts, people, others] = await Promise.all([
    model.posts(id), model.people(id), group.mine ? model.outsiders(id) : [],
  ]);
  return { group, posts, people, others };
}

export const create = (me, values) => transaction(async db => {
  const group = await model.insert({ ...values, created_by: me.id }, db);
  await model.insertOwner(group.id, me.id, db);
  return group;
}).catch(nameTaken);

export async function update(me, id, values) {
  const group = await find(me, id);
  if (!group.mine) throw new Invalid('Only the owner can change this group.');
  await model.update(id, values).catch(nameTaken);
}

export async function remove(me, id) {
  await managed(me, id);
  await model.remove(id);
}

export const join = async (me, id) => model.join(await find(me, id), me.id);

export async function leave(me, id) {
  if (!(await model.removePerson(id, me.id))) throw new Invalid('The owner cannot leave the group, but can delete it.');
}

export async function invite(me, id, memberId) {
  await managed(me, id);
  const other = await someone(me, memberId);
  await model.invite(id, other.id);
  return other;
}

export async function accept(me, id, memberId) {
  await managed(me, id);
  await model.accept(id, memberId);
}

export async function removePerson(me, id, memberId) {
  await managed(me, id);
  await model.removePerson(id, memberId);
}

export async function writePost(me, id, { body }) {
  const group = await find(me, id);
  if (group.state !== 'in') throw new Invalid('Join the group first.');
  await model.insertPost({ group_id: id, member_id: me.id, body });
}

export const removePost = (me, id) => model.removePost(id, me);
