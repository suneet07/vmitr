import { jobNames } from '../../../../shared/format.js';
import { isAbove, roleIn } from '../../../../shared/roles.js';
import { transaction } from '../../config/database.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as categories from '../categories/categories.model.js';
import * as meetings from '../meetings/meetings.model.js';
import * as members from '../members/members.model.js';
import * as news from '../news/news.model.js';
import * as regions from '../regions/regions.model.js';
import * as model from './chapters.model.js';

/* For the public pages */
export async function openChapter(slug) {
  const chapter = await model.findOpen(slug);
  if (!chapter) throw new NotFound();
  return chapter;
}

export const openList = async () =>
  (await model.open()).map(({ name, slug, area, meeting_day, meeting_time }) => ({ name, slug, area, meeting_day, meeting_time }));

/* A chapter's public page. Only members who made their contact card public are named. */
export async function publicPage(slug) {
  const chapter = await openChapter(slug);
  const [people, items] = await Promise.all([members.publicIn(chapter.id), news.publicFor(chapter.id)]);
  return { chapter, people, news: items };
}

/* For the chapter's leaders */

/* Which pages of the chapter this person can open, and whether they may change anything */
export function accessOf(me, chapter) {
  const jobs = Object.keys(jobNames).filter(job => roleIn(me, chapter, job));
  const role = roleIn(me, chapter);
  return { role, jobs, above: isAbove(role), view_only: role === 'adviser' };
}

export const newApplications = chapter => model.newApplications(chapter.id);
export const openCategories = chapter => categories.inChapter(chapter.id);

export async function saveAbout(me, chapter, values) {
  await model.update(chapter.id, values);
  await record(me, 'Changed the chapter’s public page', chapter.id);
}

/* For Vmitr admins */
export const list = () => model.withSizes();

export const regionNames = () => regions.names();

export async function forEditing(id) {
  const chapter = await model.find(id);
  if (!chapter) throw new NotFound();
  return { chapter, regions: await regionNames() };
}

const slugOf = name => {
  const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  if (!slug) throw new Invalid('Please use some English letters or numbers in the chapter name.');
  return slug;
};
const nameTaken = error => {
  throw error.code === '23505' ? new Invalid('That name is already in use.') : error;
};

export async function create(me, values) {
  const slug = slugOf(values.name);
  await transaction(async db => {
    const chapter = await model.insert({ ...values, slug }, db);
    await record(me, `Created the ${values.name} chapter`, chapter.id, db);
  }).catch(nameTaken);
}

/* The address of a chapter never changes, because its links are printed and shared */
export async function update(me, id, values) {
  slugOf(values.name);
  await transaction(async db => {
    if (!(await model.update(id, values, db))) throw new Invalid('That chapter was not found.');
    await meetings.planAgain(id, db);
    await record(me, `Edited the ${values.name} chapter`, id, db);
  }).catch(nameTaken);
}
