import { choice, date, id, whole } from '../../utils/checks.js';

/* `place` is empty for every chapter, "chapter:<id>" or "region:<id>" */
export function fee(body) {
  const [where, chosen] = String(body.place ?? '').split(':');
  const place = { chosen };
  const kind = choice(body, 'kind', 'the kind of fee', ['joining', 'renewal', 'late']);
  return {
    kind,
    chapter_id: where === 'chapter' ? id(place, 'chosen', 'a chapter') : null,
    region_id: where === 'region' ? id(place, 'chosen', 'a region') : null,
    years: kind === 'late' ? 1 : whole(body, 'years', 'the number of years', 1, 3),
    amount: whole(body, 'amount', 'the amount', 0, 1e7),
    starts_on: date(body, 'starts_on', 'the start'),
  };
}
