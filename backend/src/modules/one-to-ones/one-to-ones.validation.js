import { date, id, text } from '../../utils/checks.js';

export const oneToOne = body => ({
  other: id(body, 'other', 'who you met'),
  they_invited: body.invited_by === 'them',
  met_on: date(body, 'met_on', 'the meeting', { past: true }),
  place: text(body, 'place', 'the place', { optional: true }),
  notes: text(body, 'notes', 'what you talked about', { max: 1000, optional: true }),
});
