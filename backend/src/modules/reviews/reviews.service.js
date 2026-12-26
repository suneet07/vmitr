import { addDays, monthYear, today } from '../../../../shared/format.js';
import { isDate } from '../../utils/checks.js';
import { firstOfMonth, monthBefore, nextMonth } from '../../utils/dates.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as stats from '../stats/stats.service.js';
import * as model from './reviews.model.js';

const labels = {
  members: 'Members at the end of the month', joined: 'New members', left: 'Members who left', meetings: 'Meetings held',
  attendance: 'Attendance, %', referrals: 'Referrals given', won: 'Referrals won', meets: 'One-to-ones', visitors: 'Visitors who came',
  learning: 'Learning hours', business: 'Business reported, ₹',
};

/* A chapter's numbers for one month */
async function numbersOf(chapterId, month) {
  const next = nextMonth(month);
  const [numbers, business] = await Promise.all([
    model.numbers(chapterId, month, next), stats.business({ chapter: chapterId }, { from: month, to: addDays(next, -1) }),
  ]);
  return { ...numbers, business: business.open ? business.total : null };
}

/* The month asked for, or the last full one, beside the month before it */
export async function show(chapter, asked) {
  const now = firstOfMonth(today());
  const month = isDate(asked) && asked.endsWith('-01') && asked <= now ? asked : monthBefore(now);
  const earlier = monthBefore(month);
  const later = nextMonth(month);
  const saved = await model.find(chapter.id, [month, earlier]);
  /* A closed review keeps its numbers as they were */
  const numbers = wanted => saved.find(row => row.month === wanted)?.numbers ?? numbersOf(chapter.id, wanted);
  const [here, before] = await Promise.all([numbers(month), numbers(earlier)]);
  return {
    month, earlier, later: later <= now ? later : null, can_close: month < now,
    labels, here, before, review: saved.find(row => row.month === month) ?? null,
  };
}

export async function save(me, chapter, { month, step, words }) {
  if (step === 'open') {
    await model.reopen(chapter.id, month);
  } else {
    const closing = step === 'close'
      ? { numbers: model.keepNumbers(await numbersOf(chapter.id, month)), closed_by: me.id, closed_at: new Date() }
      : {};
    if (!(await model.save(chapter.id, month, { ...words, ...closing }))) throw new Invalid('This review is already closed.');
  }
  if (step !== 'save') await record(me, `${step === 'close' ? 'Closed' : 'Opened again'} the review of ${monthYear(month)}`, chapter.id);
}
