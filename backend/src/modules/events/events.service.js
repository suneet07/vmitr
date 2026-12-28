import { day, longDay, time } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { env, onlinePayments } from '../../config/env.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as chapters from '../chapters/chapters.model.js';
import { tell } from '../emails/emails.service.js';
import * as fees from '../fees/fees.service.js';
import * as learning from '../learning/learning.model.js';
import * as payments from '../payments/payments.model.js';
import * as model from './events.model.js';

/* For every member */

export async function forMember(me) {
  const [coming, past] = await Promise.all([model.coming(me), model.past(me)]);
  const priced = await Promise.all(coming.map(async event => ({ ...event, cost: event.price ? await fees.priceText(event.price) : 'Free' })));
  return { coming: priced, past, online: onlinePayments, test: env.pretendPayments };
}

export async function book(me, id) {
  const event = await transaction(async db => {
    const found = await model.lockBookable(id, me, db);
    if (!found) throw new Invalid('This event can no longer be booked.');
    if (found.seats && await model.countBookings(id, db) >= found.seats) throw new Invalid('Sorry, this event is full.');
    const booking = await model.book(id, me.id, db);
    if (!booking) throw new Invalid('You already have a place.');
    if (found.price) {
      await payments.insert({
        kind: 'event', member_id: me.id, booking_id: booking.id, chapter_id: found.chapter_id ?? me.chapter_id,
        label: `Event: ${found.title}`, ...await fees.withTax(found.price),
      }, db);
    }
    return found;
  });
  const when = `${longDay(event.held_on)}, ${time(event.start_time)}`;
  await tell('booking', me.email, { name: me.name, event: event.title, when, venue: event.place }, { href: '/dashboard/events' });
}

export const giveUp = (me, id) => transaction(async db => {
  const booking = await model.lockBooking(id, me.id, db);
  if (!booking) throw new Invalid('That booking was not found.');
  if (await payments.bookingIsPaid(booking.id, db)) {
    throw new Invalid('You already paid for this event. Please ask Vmitr to cancel it.');
  }
  await payments.cancelOfBooking(booking.id, db);
  await model.removeBooking(booking.id, db);
});

/* For Vmitr admins */

const places = async () => (await chapters.active()).map(({ id, name }) => ({ id, name }));

export async function list() {
  const [rows, options] = await Promise.all([model.all(), places()]);
  return { rows, chapters: options };
}

export async function show(id) {
  const event = await model.find(id);
  if (!event) throw new NotFound();
  const [people, options] = await Promise.all([model.bookings(id), places()]);
  return { event, people, chapters: options };
}

export async function create(me, values) {
  await model.insert(values);
  await record(me, `Added the event ${values.title}, ${day(values.held_on)}`, values.chapter_id);
}

export async function update(me, id, values) {
  await model.update(id, values);
  await record(me, `Changed the event ${values.title}, ${day(values.held_on)}`, values.chapter_id);
}

/* Open payments are cancelled too. Returns how many people already paid and should get their money back. */
export const cancel = (me, id) => transaction(async db => {
  const event = await model.cancel(id, db);
  if (!event) throw new Invalid('This event is already cancelled.');
  await payments.cancelOfEvent(id, db);
  await record(me, `Cancelled the event ${event.title}`, event.chapter_id, db);
  return payments.countPaidForEvent(id, db);
});

/* Who came. Their learning hours are added, or taken back when the tick is removed. */
export const saveCame = (id, bookingIds) => transaction(async db => {
  const event = await model.lockStarted(id, db);
  if (!event) throw new Invalid('You can tick who came from the day of the event.');
  await model.markCame(id, bookingIds, db);
  await learning.syncEvent(event, db);
});
