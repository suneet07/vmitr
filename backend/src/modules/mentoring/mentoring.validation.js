import { id, list } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

export const ticks = body => ({
  weeks: [...new Set(list(body, 'week').map(Number))].filter(week => Number.isInteger(week) && week >= 1 && week <= 8),
});

export function pair(body) {
  const mentee = id(body, 'mentee', 'the new member');
  const mentor = id(body, 'mentor', 'the mentor');
  if (mentee === mentor) throw new Invalid('Please choose two different members.');
  return { mentee, mentor };
}
