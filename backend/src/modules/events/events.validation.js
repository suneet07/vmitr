import { clock, date, id, isId, list, text, whole } from '../../utils/checks.js';

export const event = body => ({
  title: text(body, 'title', 'the title', { max: 120 }),
  about: text(body, 'about', 'the description', { max: 3000, optional: true }),
  place: text(body, 'place', 'the place', { max: 300 }),
  chapter_id: id(body, 'chapter', 'a chapter', { optional: true }),
  held_on: date(body, 'held_on', 'the event'),
  start_time: clock(body, 'start_time', 'the start time'),
  seats: String(body.seats ?? '').trim() ? whole(body, 'seats', 'the number of places', 1, 10000) : null,
  price: whole(body, 'price', 'the price', 0, 1e6),
  learning_hours: whole(body, 'learning_hours', 'the learning hours', 0, 10),
});

/* The bookings of the people who came */
export const came = body => ({ came: list(body, 'came').filter(isId) });
