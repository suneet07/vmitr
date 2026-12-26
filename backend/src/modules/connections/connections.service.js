import { Invalid } from '../../utils/errors.js';
import { tell } from '../emails/emails.service.js';
import { someone } from '../members/members.service.js';
import * as model from './connections.model.js';

/* Members of one chapter are connected by themselves. This is for members of other chapters. */
export const list = me => model.list(me.id);

export async function ask(me, memberId) {
  const other = await someone(me, memberId);
  if (other.chapter_id === me.chapter_id) throw new Invalid('You are already connected, because you are in the same chapter.');
  if (!(await model.ask(me.id, other.id))) throw new Invalid('There is already a request between you two.');
  await tell('connection', other.email, { name: other.name, from: me.name, chapter: me.chapter }, { href: '/dashboard/connections' });
}

export const accept = (me, memberId) => model.accept(memberId, me.id);
export const remove = (me, memberId) => model.remove(memberId, me.id);
