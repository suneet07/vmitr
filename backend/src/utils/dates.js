import { addDays, today } from '../../../shared/format.js';
import { isDate } from './checks.js';

/* The same day some years later. 29 February becomes 28 February. */
export const addYears = (date, years) => {
  const next = `${Number(date.slice(0, 4)) + years}${date.slice(4)}`;
  return next.endsWith('-02-29') ? `${next.slice(0, 5)}02-28` : next;
};

export const firstOfMonth = date => `${date.slice(0, 8)}01`;
export const nextMonth = date => firstOfMonth(addDays(firstOfMonth(date), 32));
export const monthBefore = date => firstOfMonth(addDays(firstOfMonth(date), -1));

/* The time ranges people can choose, each with the range just before it for comparison */
export const periods = { month: 'This month', half: 'Last 6 months', year: 'Last 12 months', all: 'All time' };

export function readPeriod(value) {
  const key = Object.hasOwn(periods, value ?? '') ? value : 'month';
  const now = today();
  if (key === 'all') return { key, from: '2000-01-01', to: now, before: null };

  const back = { month: 0, half: 5, year: 11 }[key];
  const monthsAgo = months => new Date(Date.UTC(+now.slice(0, 4), +now.slice(5, 7) - 1 - months, 1)).toISOString().slice(0, 10);
  const from = monthsAgo(back);
  const start = monthsAgo(2 * back + 1);
  /* "This month" is compared with the same days of last month, so the first week does not look like a drop */
  const end = addDays(start, Math.round((new Date(now) - new Date(from)) / 864e5));
  return {
    key, from, to: now,
    before: {
      from: start,
      to: key === 'month' && end >= from ? addDays(from, -1) : end,
      label: key === 'month' ? 'same days last month' : `the ${back + 1} months before`,
    },
  };
}

/* Two dates somebody typed. A missing or impossible one gets the usual value, and two in the wrong order change places. */
export function readRange({ from, to }, usual) {
  const [first, last] = [isDate(from) ? from : readPeriod(usual).from, isDate(to) ? to : today()];
  return first <= last ? { from: first, to: last } : { from: last, to: first };
}
