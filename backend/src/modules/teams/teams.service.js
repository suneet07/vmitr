import { jobNames, jobWork } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as members from '../members/members.model.js';
import { memberOf } from '../members/members.service.js';
import * as model from './teams.model.js';

const jobs = Object.keys(jobNames);

/* Every job in each chapter, with who holds it. A job without anyone is vacant. */
export async function ofChapters(chapters) {
  if (!chapters.length) return [];
  const people = await model.holders(chapters.map(chapter => chapter.id));
  return chapters.map(({ id, name, slug }) => {
    const here = people.filter(person => person.chapter_id === id);
    return { name, slug, jobs: jobs.map(job => ({ job, people: here.filter(person => person.job === job) })) };
  });
}

export async function show(chapter) {
  const [[{ jobs: list }], people] = await Promise.all([ofChapters([chapter]), members.activeIn(chapter.id)]);
  return { jobs: list.map(row => ({ ...row, work: jobWork[row.job] })), people: people.map(({ id, name }) => ({ id, name })) };
}

export async function give(me, chapter, { member, job }) {
  const person = await memberOf(chapter, member);
  await transaction(async db => {
    if (!(await model.add(person.id, job, db))) throw new Invalid(`${person.name} already has this job.`);
    await record(me, `Made ${person.name} ${jobNames[job].toLowerCase()}`, chapter.id, db);
  });
}

export const take = (me, chapter, { member, job }) => transaction(async db => {
  const person = await model.remove(member, job, chapter.id, db);
  if (person) await record(me, `${person.name} is no longer ${jobNames[job].toLowerCase()}`, chapter.id, db);
});
