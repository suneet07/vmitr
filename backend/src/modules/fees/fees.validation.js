import { choice, date, id, whole } from '../../utils/checks.js';

export function fee(body) {
  const kind = choice(body, 'kind', 'the kind of fee', ['joining', 'renewal', 'late']);
  return {
    kind,
    chapter_id: id(body, 'chapter', 'a chapter', { optional: true }),
    years: kind === 'late' ? 1 : whole(body, 'years', 'the number of years', 1, 3),
    amount: whole(body, 'amount', 'the amount', 0, 1e7),
    starts_on: date(body, 'starts_on', 'the start'),
  };
}
