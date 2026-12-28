import { businessKind, day, memberStatus, phoneText, visitorStatus } from '../../../../shared/format.js';
import { isDate } from '../../utils/checks.js';
import { readPeriod } from '../../utils/dates.js';
import { NotFound } from '../../utils/errors.js';
import * as stats from '../stats/stats.service.js';
import * as model from './reports.model.js';

/* The page, the print view and the Excel file all use the same table.
   A column is [title, type], where type is 'text' or 'number'. */
const reports = {
  attendance: {
    title: 'Attendance',
    columns: [
      ['Member', 'text'], ['Meetings', 'number'], ['Present', 'number'], ['Late', 'number'], ['Substitute', 'number'],
      ['Medical', 'number'], ['Absent', 'number'], ['Came or sent someone, %', 'number'],
    ],
    rows: async (chapterId, range) => (await model.attendance(chapterId, range)).map(row => [
      row.name, row.total, row.present, row.late, row.substitute, row.medical, row.absent,
      Math.round(((row.present + row.late + row.substitute) / row.total) * 100),
    ]),
  },
  activity: {
    title: 'Member activity',
    columns: [
      ['Member', 'text'], ['Referrals given', 'number'], ['Of those, won', 'number'], ['Referrals received', 'number'],
      ['One-to-ones', 'number'], ['Visitors who came', 'number'],
    ],
    rows: async (chapterId, range) => (await model.activity(chapterId, range))
      .map(row => [row.name, row.given, row.won, row.received, row.meets, row.visitors]),
  },
  business: {
    title: 'Business',
    note: 'Only totals are shown, and only when at least three members entered business, so nobody’s amount can be worked out.',
    columns: [['Kind', 'text'], ['Amount in rupees', 'number']],
    rows: async (chapterId, range) => {
      const business = await stats.business({ chapter: chapterId }, range);
      if (!business.open) return [];
      const kinds = business.split ? business.kinds.map(kind => [businessKind[kind], business[kind]]) : [];
      return [...kinds, ['Total', business.total]];
    },
  },
  visitors: {
    title: 'Visitors',
    columns: [
      ['Meeting', 'text'], ['Visitor', 'text'], ['Business', 'text'], ['Type', 'text'], ['Phone', 'text'], ['Invited by', 'text'], ['Stage', 'text'],
    ],
    rows: async (chapterId, range) => (await model.visitors(chapterId, range)).map(row => [
      day(row.held_on), row.name, row.company, row.business_type, phoneText(row.phone), row.host ?? '', visitorStatus[row.status],
    ]),
  },
  members: {
    title: 'Member list',
    undated: true,
    columns: [
      ['Member', 'text'], ['Business', 'text'], ['Category', 'text'], ['Phone', 'text'], ['Email', 'text'], ['Joined', 'text'],
      ['Renewal', 'text'], ['Status', 'text'],
    ],
    rows: async chapterId => (await model.members(chapterId)).map(row => [
      row.name, row.company, row.category ?? '', phoneText(row.phone), row.email, day(row.joined_on), day(row.renews_on), memberStatus[row.status],
    ]),
  },
};

export async function show(chapter, query) {
  const kind = Object.hasOwn(reports, query.report ?? '') ? query.report : 'attendance';
  const usual = readPeriod('half');
  const range = { from: isDate(query.from) ? query.from : usual.from, to: isDate(query.to) ? query.to : usual.to };
  const { title, note, undated, columns, rows } = reports[kind];
  return {
    kinds: Object.entries(reports).map(([key, report]) => ({ key, title: report.title })),
    kind, range, title, note, undated, columns, rows: await rows(chapter.id, range),
  };
}

export async function sheet(chapter, { report: kind, from, to }) {
  if (!Object.hasOwn(reports, kind ?? '') || !isDate(from) || !isDate(to)) throw new NotFound('That report was not found.');
  const { columns, rows } = reports[kind];
  return { name: `${chapter.slug}-${kind}-${from}-to-${to}`, columns, rows: await rows(chapter.id, { from, to }) };
}
