import { day, marks } from '../../../../shared/format.js';
import * as goals from '../goals/goals.model.js';
import * as scores from '../scores/scores.service.js';
import * as model from './history.model.js';

const columns = [
  ['Week from', 'text'], ['Meeting', 'text'], ['Referrals given', 'number'], ['Referrals received', 'number'],
  ['One-to-ones', 'number'], ['Visitors', 'number'], ['Learning hours', 'number'], ['Business, ₹', 'number'],
];

/* The page and the Excel file both use this table */
export async function weekByWeek(me, weeks) {
  const rows = await model.weekByWeek(me.id, weeks);
  return {
    columns,
    rows: rows.map(row => [
      day(row.start), marks[row.mark] ?? '', row.given, row.received, row.meets, row.visitors, row.learning, row.business,
    ]),
  };
}

export async function overview(me) {
  const [report, score, running] = await Promise.all([
    weekByWeek(me, 26), scores.ofMember(me.id), goals.forMember(me.chapter_id, me.id),
  ]);
  return { report, score, goals: running };
}
