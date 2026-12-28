import { today } from '../../../../shared/format.js';
import { isDate } from '../../utils/checks.js';
import { periods, readPeriod } from '../../utils/dates.js';
import * as dashboards from '../dashboards/dashboards.model.js';
import * as stats from '../stats/stats.service.js';
import * as teams from '../teams/teams.service.js';
import { healthOf } from './health.js';
import * as model from './oversight.model.js';

const by = (rows, key = 'id') => Object.fromEntries(rows.map(row => [row[key], row]));

/* The chapters where this person sees payments and applications too: not the ones they only advise */
const managed = async me => (await model.chaptersOf(me)).filter(chapter => me.is_admin || chapter.manages);

export async function healthIn(ids) {
  return by((await model.healthNumbers(ids)).map(row => ({ id: row.id, ...healthOf(row) })));
}

/* The home page for someone who looks after chapters */
export async function overview(me, chosen) {
  const period = readPeriod(chosen);
  const chapters = await model.chaptersOf(me);
  const ids = chapters.map(chapter => chapter.id);
  const sees = { period, periods, manages: me.is_admin || me.regions.length > 0, regions: [...new Set(chapters.map(row => row.region).filter(Boolean))] };
  if (!ids.length) return { ...sees, chapters: [], overview: null };
  const [numbers, health, results, waiting] = await Promise.all([
    stats.overview({ chapters: ids }, period), healthIn(ids), dashboards.chapters(period, ids), model.waiting(ids),
  ]);
  const [result, open] = [by(results), by(waiting)];
  return {
    ...sees, overview: numbers,
    chapters: chapters.map(chapter => {
      const { applications, late_renewals: renewals, ...rest } = open[chapter.id];
      const waits = me.is_admin || chapter.manages ? open[chapter.id] : { ...rest, applications: 0, late_renewals: 0 };
      return { ...chapter, ...result[chapter.id], health: health[chapter.id], waiting: waits };
    }),
  };
}

export async function team(me) {
  const chapters = await model.chaptersOf(me);
  return { chapters: await teams.ofChapters(chapters), can_change: me.is_admin || me.regions.length > 0 };
}

export async function applications(me) {
  const chapters = await managed(me);
  return chapters.length ? model.applications(chapters.map(chapter => chapter.id)) : [];
}

export async function money(me, { from, to }) {
  const usual = readPeriod('year');
  const range = { from: isDate(from) ? from : usual.from, to: isDate(to) ? to : today() };
  const chapters = await managed(me);
  return { range, rows: chapters.length ? await model.money(chapters.map(chapter => chapter.id), range) : [] };
}
