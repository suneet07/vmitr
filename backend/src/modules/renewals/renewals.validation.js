import { choice, text } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

export function answer(body) {
  const values = {
    answer: choice(body, 'answer', 'an answer', ['yes', 'no']),
    note: text(body, 'note', 'the note', { max: 500, optional: true }),
  };
  if (values.answer === 'no' && !values.note) throw new Invalid('Please write down why, for the other leaders. The member does not see it.');
  return values;
}
