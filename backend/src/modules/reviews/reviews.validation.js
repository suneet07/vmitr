import { choice, date, text } from '../../utils/checks.js';
import { firstOfMonth } from '../../utils/dates.js';

const words = (body, name, label) => text(body, name, label, { max: 2000, optional: true });

export const review = body => ({
  month: firstOfMonth(date(body, 'month', 'the month')),
  step: choice(body, 'step', 'what to do', ['save', 'close', 'open']),
  words: {
    went_well: words(body, 'went_well', 'what went well'),
    to_improve: words(body, 'to_improve', 'what to improve'),
    next_steps: words(body, 'next_steps', 'the next steps'),
  },
});
