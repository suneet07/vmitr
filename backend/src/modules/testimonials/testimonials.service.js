import { Invalid } from '../../utils/errors.js';
import { tell } from '../emails/emails.service.js';
import * as members from '../members/members.model.js';
import { someone } from '../members/members.service.js';
import * as model from './testimonials.model.js';

export async function overview(me, view) {
  const [people, rows, asked] = await Promise.all([
    members.colleagues(me), view === 'received' ? model.about(me.id) : model.writtenBy(me.id), model.askedOf(me.id),
  ]);
  return { people, rows, asked };
}

export async function ask(me, memberId) {
  const other = await someone(me, memberId);
  if (!(await model.ask(other.id, me.id))) {
    throw new Invalid(`You already asked ${other.name}, or have a testimonial from them.`);
  }
  await tell('testimonial_asked', other.email, { name: other.name, from: me.name }, { href: '/dashboard/testimonials' });
  return other;
}

export async function write(me, { member, text }) {
  const other = await someone(me, member);
  const earlier = await model.find(me.id, other.id);
  await model.save(me.id, other.id, text);
  if (!earlier?.text) {
    await tell('testimonial', other.email, { name: other.name, from: me.name }, { href: '/dashboard/testimonials?view=received' });
  }
  return other;
}

export const show = (me, id, shown) => model.show(id, me.id, shown);
export const remove = (me, id) => model.remove(id, me.id);
