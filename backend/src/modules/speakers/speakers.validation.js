import { choice, id, text } from '../../utils/checks.js';

/* No member means no speaker for that date */
export const speaker = body => ({
  member: id(body, 'member', 'a member', { optional: true }),
  topic: text(body, 'topic', 'the topic', { max: 150, optional: true }),
});

export function answer(body) {
  const status = choice(body, 'status', 'an answer', ['confirmed', 'declined']);
  return { status, topic: text(body, 'topic', 'your topic', { max: 150, optional: status === 'declined' }) };
}
