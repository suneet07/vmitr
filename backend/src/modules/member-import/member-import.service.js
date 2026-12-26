import { phoneText, plural, today } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { cleanPhone, isDate, isEmail } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as chapters from '../chapters/chapters.model.js';
import * as model from './member-import.model.js';

export const openChapters = async () => (await chapters.active()).map(({ id, name }) => ({ id, name }));

/* Checks every row of a pasted or uploaded list. Nothing is saved unless every row is right and `save` is true. */
export async function run(me, { chapterId, rows, save }) {
  const chapter = await chapters.find(chapterId);
  if (!chapter) throw new Invalid('That chapter was not found.');
  const known = new Map((await model.categories()).map(row => [row.name, row.id]));
  const emails = new Set((await model.emails()).map(row => row.email));
  const seats = new Set((await model.takenSeats(chapterId)).map(row => row.category_id));
  const added = new Set();

  const checked = rows.map(raw => {
    const cell = key => String(raw?.[key] ?? '').trim().slice(0, 200);
    const row = {
      name: cell('name'), company: cell('company'), email: cell('email').toLowerCase(),
      phone: cleanPhone(cell('phone')), category: cell('category'), renews_on: cell('renews_on'),
    };
    const lower = row.category.toLowerCase();
    const seat = known.get(lower) ?? lower;
    const problems = [];
    if (!row.name) problems.push('name is missing');
    if (!isEmail(row.email)) problems.push('email is missing or wrong');
    else if (emails.has(row.email)) problems.push('email is already used');
    if (!row.phone) problems.push('phone number is missing or wrong');
    if (!row.category) problems.push('category is missing');
    else if (seats.has(seat)) problems.push('category is already taken in this chapter');
    if (row.renews_on && !isDate(row.renews_on)) problems.push('renewal date should look like 2027-03-31');
    /* So a second row with the same address or category is found too */
    emails.add(row.email);
    seats.add(seat);
    if (row.category && !known.has(lower)) added.add(row.category);
    return { ...row, phone: row.phone ? phoneText(row.phone) : cell('phone'), stored: row.phone, problems };
  });
  const result = { rows: checked, newCategories: [...added] };
  if (!save || checked.some(row => row.problems.length)) return result;

  try {
    await transaction(async db => {
      for (const name of added) {
        const category = await model.insertCategory(name, db);
        if (category) known.set(name.toLowerCase(), category.id);
      }
      await model.insertMembers(checked.map(row => ({
        chapter_id: chapterId, name: row.name, company: row.company, email: row.email, phone: row.stored,
        category_id: known.get(row.category.toLowerCase()), renews_on: row.renews_on || null, joined_on: today(),
      })), db);
      await record(me, `Imported ${plural(checked.length, 'member')} from a list`, chapterId, db);
    });
  } catch (error) {
    console.error('Import:', error);
    return { ...result, error: 'The list could not be saved, and no one was added. Please check it again.' };
  }
  return { saved: checked.length };
}
