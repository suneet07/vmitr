import { Invalid, NotFound } from '../../utils/errors.js';
import { tell } from '../emails/emails.service.js';
import { colleague } from '../members/members.service.js';
import * as model from './referrals.model.js';

export const list = (me, view) => (view === 'given' ? model.given(me.id) : model.received(me.id));

export async function find(me, id) {
  const referral = await model.findOpen(id, me.id);
  if (!referral) throw new NotFound();
  return referral;
}

export async function create(me, values) {
  const receiver = await colleague(me, values.receiver_id);
  await model.insert({ ...values, chapter_id: me.chapter_id, giver_id: me.id });
  await tell('referral', receiver.email, { name: receiver.name, from: me.name }, { href: '/dashboard/referrals' });
}

export async function update(me, id, values) {
  await colleague(me, values.receiver_id);
  if (!(await model.update(id, me.id, values))) {
    throw new Invalid('This referral can no longer be changed, because the member has started on it or the week was closed.');
  }
}

export async function remove(me, id) {
  if (!(await model.remove(id, me.id))) {
    throw new Invalid('This referral can no longer be deleted, because the member has started on it or the week was closed.');
  }
}

const stages = { new: 0, contacted: 1, talking: 2, won: 3 };

export async function move(me, id, status) {
  if (!(await model.move(id, me.id, status, stages[status]))) {
    throw new Invalid('Only the member who received this referral can move it.');
  }
}
