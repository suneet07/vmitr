import { choice, date, id, text, whole } from '../../utils/checks.js';
import { received } from '../payments/payments.validation.js';

export { record as payment } from '../payments/payments.validation.js';

export const renewal = body => ({
  member: id(body, 'member', 'the member'),
  years: whole(body, 'years', 'the number of years', 1, 3),
  ...received(body),
});

export const entry = body => ({
  direction: choice(body, 'direction', 'in or out', ['in', 'out']),
  amount: whole(body, 'amount', 'the amount', 1, 1e7),
  what: text(body, 'what', 'what it was for', { max: 200 }),
  happened_on: date(body, 'happened_on', 'the entry', { past: true }),
});
