import { businessKind, day, goalKinds, heat, memberStatus, phoneText, referralStatus, visitorStatus } from '../../../../shared/format.js';
import { isDate } from '../../utils/checks.js';
import { readPeriod } from '../../utils/dates.js';
import { NotFound } from '../../utils/errors.js';
import * as categories from '../categories/categories.model.js';
import * as goals from '../goals/goals.model.js';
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
  meetings: {
    title: 'Week by week',
    columns: [
      ['Meeting', 'text'], ['Came', 'number'], ['Members marked', 'number'], ['Visitors', 'number'], ['Referrals', 'number'], ['One-to-ones', 'number'],
      ['State', 'text'],
    ],
    rows: async (chapterId, range) => (await model.meetings(chapterId, range)).map(row => [
      day(row.held_on), row.came, row.marks, row.visitors, row.referrals, row.meets,
      { planned: 'Not submitted', submitted: 'Submitted', holiday: 'Holiday' }[row.status],
    ]),
  },
  referrals: {
    title: 'Referrals',
    note: 'The customers’ names stay between the two members.',
    columns: [['Date', 'text'], ['Given by', 'text'], ['Given to', 'text'], ['Kind', 'text'], ['How keen', 'text'], ['Stage', 'text']],
    rows: async (chapterId, range) => (await model.referrals(chapterId, range)).map(row => [
      day(row.given_on), row.giver, row.receiver, row.own_need ? 'Own need' : 'Someone they know', heat[row.heat], referralStatus[row.status],
    ]),
  },
  meets: {
    title: 'One-to-ones',
    columns: [['Date', 'text'], ['Member', 'text'], ['Met', 'text'], ['Place', 'text']],
    rows: async (chapterId, range) => (await model.oneToOnes(chapterId, range)).map(row => [day(row.met_on), row.one, row.other, row.place]),
  },
  notmet: {
    title: 'Who has not met yet',
    columns: [['Member', 'text'], ['Still to meet', 'number'], ['Names', 'text']],
    rows: async (chapterId, range) => (await model.notMet(chapterId, range)).map(row => [row.one, row.count, row.others]),
  },
  learning: {
    title: 'Learning',
    columns: [['Member', 'text'], ['Hours', 'number'], ['Courses', 'number'], ['Events', 'number'], ['Last time', 'text']],
    rows: async (chapterId, range) => (await model.learning(chapterId, range)).map(row => [row.name, row.hours, row.courses, row.events, day(row.last)]),
  },
  training: {
    title: 'Assigned training',
    undated: true,
    columns: [['Member', 'text'], ['Course', 'text'], ['Due', 'text'], ['State', 'text']],
    rows: async chapterId => (await model.training(chapterId)).map(row => [row.name, row.title, day(row.due_on), row.finished ? 'Finished' : 'Open']),
  },
  speakers: {
    title: 'Speakers and topics',
    columns: [['Meeting', 'text'], ['Speaker', 'text'], ['Topic', 'text'], ['Answer', 'text'], ['Learning topic', 'text']],
    rows: async (chapterId, range) => (await model.speakers(chapterId, range)).map(row => [
      day(row.held_on), row.name ?? '', row.topic ?? '', { asked: 'Asked', confirmed: 'Confirmed', declined: 'Cannot come' }[row.status] ?? '', row.learning_topic,
    ]),
  },
  substitutes: {
    title: 'Substitutes',
    columns: [['Meeting', 'text'], ['Member', 'text'], ['Substitute', 'text'], ['Phone', 'text']],
    rows: async (chapterId, range) => (await model.substitutes(chapterId, range))
      .map(row => [day(row.held_on), row.name, row.substitute_name, phoneText(row.substitute_phone)]),
  },
  goals: {
    title: 'Goals',
    undated: true,
    columns: [['For', 'text'], ['What', 'text'], ['Until', 'text'], ['Target', 'number'], ['Done', 'number']],
    rows: async chapterId => (await goals.ofChapter(chapterId))
      .map(row => [row.name ?? 'The whole chapter', goalKinds[row.kind], day(row.to_on), row.target, row.done]),
  },
  categories: {
    title: 'Open categories',
    undated: true,
    columns: [['Category', 'text'], ['Goes with', 'text']],
    rows: async chapterId => (await categories.inChapter(chapterId)).filter(row => !row.people).map(row => [row.name, row.family]),
  },
  changes: {
    title: 'Joined and left',
    columns: [['Date', 'text'], ['Member', 'text'], ['Business', 'text'], ['What', 'text']],
    rows: async (chapterId, range) => (await model.changes(chapterId, range)).map(row => [day(row.on), row.name, row.company, row.what]),
  },
  sponsors: {
    title: 'Who brought whom',
    columns: [['Brought by', 'text'], ['New member', 'text'], ['Category', 'text'], ['Joined', 'text'], ['Status', 'text']],
    rows: async (chapterId, range) => (await model.sponsors(chapterId, range))
      .map(row => [row.sponsor, row.name, row.category ?? '', day(row.joined_on), memberStatus[row.status]]),
  },
  length: {
    title: 'Length of membership',
    undated: true,
    columns: [['Member', 'text'], ['Joined', 'text'], ['Years', 'number'], ['Months', 'number'], ['Renewal', 'text']],
    rows: async chapterId => (await model.length(chapterId)).map(row => [row.name, day(row.joined_on), row.years, row.months, day(row.renews_on)]),
  },
  testimonials: {
    title: 'Testimonials',
    columns: [['Member', 'text'], ['Written', 'number'], ['Received', 'number']],
    rows: async (chapterId, range) => (await model.testimonials(chapterId, range)).map(row => [row.name, row.written, row.received]),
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
