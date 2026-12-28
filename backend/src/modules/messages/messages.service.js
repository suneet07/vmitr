import { today } from '../../../../shared/format.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { tell } from '../emails/emails.service.js';
import * as members from '../members/members.model.js';
import { someone } from '../members/members.service.js';
import * as model from './messages.model.js';

export const list = me => model.conversations(me.id);

/* Opening a conversation marks it as read */
export async function open(me, memberId) {
  const other = memberId === me.id ? null : await members.find(memberId);
  if (!other) throw new NotFound();
  await model.markRead(memberId, me.id);
  return { other: { id: other.id, name: other.name, status: other.status }, rows: await model.between(me.id, memberId) };
}

/* An email goes out for the first message from each person, once a day */
export async function send(me, memberId, { body }) {
  const other = await someone(me, memberId);
  if (await model.sentInLastHour(me.id) >= 60) {
    throw new Invalid('That is a lot of messages in one hour. Please try again later.');
  }
  await model.insert({ from_id: me.id, to_id: other.id, body });
  await tell('message', other.email, { name: other.name, from: me.name },
    { href: `/dashboard/messages/${me.id}`, once: `message:${me.id}:${other.id}:${today()}` });
}
