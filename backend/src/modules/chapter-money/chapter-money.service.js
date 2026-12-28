import { day, paymentMethods, rupees, today } from '../../../../shared/format.js';
import { isDate } from '../../utils/checks.js';
import { readPeriod } from '../../utils/dates.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as fees from '../fees/fees.service.js';
import * as members from '../members/members.model.js';
import { memberOf } from '../members/members.service.js';
import * as payments from '../payments/payments.service.js';
import * as model from './chapter-money.model.js';

const rangeOf = ({ from, to }) => ({ from: isDate(from) ? from : readPeriod('year').from, to: isDate(to) ? to : today() });

/* What the treasurer sees: only this chapter's payments, and never the members' own business */
export async function show(chapter, query) {
  const range = rangeOf(query);
  const [due, received, total, renewals, book, lengths] = await Promise.all([
    model.due(chapter.id), model.received(chapter.id, range), model.total(chapter.id, range), model.renewals(chapter.id), model.book(chapter.id),
    fees.choices(chapter.id, 'renewal'),
  ]);
  const balance = book[0]?.balance ?? 0;
  return { range, due, received, total, renewals, book, balance, years: lengths.map(({ years }) => years) };
}

/* Money that arrived in cash, by UPI, bank or cheque */
export async function recordPayment(me, chapter, id, values) {
  if (!(await model.isDueIn(chapter.id, id))) throw new Invalid('This payment is not open any more. Please reload the page.');
  await payments.recordPayment(me, id, values);
}

/* The price is always the one Vmitr set. A treasurer cannot change it. */
export async function renew(me, chapter, { member, years, method, reference }) {
  const { id } = await memberOf(chapter, member);
  await payments.renewAtUsualPrice(me, await members.find(id), { years, method, reference });
}

export async function addEntry(me, chapter, entry) {
  await model.insertEntry({ ...entry, chapter_id: chapter.id, member_id: me.id });
  await record(me, `Money book: ${rupees(entry.amount)} ${entry.direction}, ${entry.what}`, chapter.id);
}

export async function removeEntry(me, chapter, id) {
  const gone = await model.removeEntry(id, chapter.id);
  if (gone) await record(me, `Money book: removed ${rupees(gone.amount)} ${gone.direction}, ${gone.what}`, chapter.id);
}

/* Excel files: membership payments, or the money book */
export async function sheet(chapter, query) {
  if (query.what === 'book') {
    const rows = (await model.book(chapter.id)).toReversed();
    return {
      name: `${chapter.slug}-money-book`,
      columns: [['Date', 'text'], ['For', 'text'], ['In', 'number'], ['Out', 'number'], ['Balance', 'number'], ['Written by', 'text']],
      rows: rows.map(row => [
        day(row.happened_on), row.what, row.direction === 'in' ? row.amount : 0, row.direction === 'out' ? row.amount : 0, row.balance, row.by ?? '',
      ]),
    };
  }
  if (!isDate(query.from) || !isDate(query.to)) throw new NotFound();
  const rows = await model.received(chapter.id, query);
  return {
    name: `${chapter.slug}-payments-${query.from}-to-${query.to}`,
    columns: [['Date', 'text'], ['Name', 'text'], ['For', 'text'], ['Paid by', 'text'], ['Reference', 'text'], ['Invoice', 'text'], ['Total', 'number']],
    rows: rows.map(row => [day(row.paid_on), row.who, row.label, paymentMethods[row.method], row.reference, row.invoice_no, row.total]),
  };
}
