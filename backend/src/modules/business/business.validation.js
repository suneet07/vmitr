import { businessKind } from '../../../../shared/format.js';
import { choice, date, id, text, whole } from '../../utils/checks.js';

/* `giver` is a member's id, or 'other' with a name. A `referral` already says who gave it. */
export function business(body) {
  const referral = id(body, 'referral', 'the referral', { optional: true });
  const outside = !referral && body.giver === 'other';
  return {
    referral,
    giver: referral || outside ? null : id(body, 'giver', 'who you want to thank'),
    giver_name: outside ? text(body, 'giver_name', 'who you want to thank') : '',
    values: {
      kind: choice(body, 'kind', 'the kind of business', Object.keys(businessKind)),
      amount: whole(body, 'amount', 'the amount', 1, 1e9),
      received_on: date(body, 'received_on', 'the business', { past: true }),
      note: text(body, 'note', 'the note', { max: 1000, optional: true }),
    },
  };
}
